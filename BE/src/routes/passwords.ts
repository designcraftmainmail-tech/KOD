import { Hono, type Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import type { WorkerEnv } from '../config/env.ts'
import { digest, session, writeTokens, type Session } from '../auth/session.ts'
import { recoveryLifetime } from '../auth/state.ts'
import { exchange, recoveryRedirect, sendRecovery } from '../auth/passwords.ts'
import { authApi } from '../config/supabase.ts'
import { loadActiveProfile, requireBusinessAccess, verifyIdentity } from '../middleware/auth.ts'

type Ctx = Context<WorkerEnv>
const email = z.string().trim().max(254).toLowerCase().pipe(z.email())
const newPassword = z.string().max(128)
  .refine(value => Array.from(value.trim()).length >= 8 &&
    /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value) && /[\p{P}\p{S}]/u.test(value) &&
    new TextEncoder().encode(value).length <= 72)
const confirmPassword = z.string().max(128)
const forgot = z.strictObject({ email })
const reset = z.strictObject({
  newPassword, confirmPassword, code: z.uuid(),
}).refine(v => v.newPassword === v.confirmPassword)
const change = z.strictObject({
  newPassword, confirmPassword, currentPassword: z.string().min(1).max(1024),
}).refine(v => v.newPassword === v.confirmPassword && v.newPassword !== v.currentPassword)
const recoveryCookie = '__Host-kod-recovery'
const options = { path: '/', httpOnly: true, secure: true, sameSite: 'Strict' } as const
const invalid = (c: Ctx) => c.json({ error: 'Invalid request' }, 400)
const rejected = (c: Ctx) => c.json({ error: 'Password update rejected' }, 400)
const unavailable = (c: Ctx) => c.json({ error: 'Sign in again or request a new recovery email' }, 503)

async function throttle(c: Ctx, action: string, identity: string) {
  const limiter = c.env.PASSWORD_LIMIT
  if (!limiter) return unavailable(c)
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown'
  for (const [kind, value] of [['ip', ip], ['account', identity]] as const) {
    const key = action + ':' + kind + ':' + await digest(value)
    if (!(await limiter.limit({ key })).success) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests' }, 429)
    }
  }
}

async function update(c: Ctx, current: Session, next: string, previous?: string) {
  const key = crypto.randomUUID()
  const account = current.account
  if (await account.account({ action: 'lock', key, expected: current.cutoff }) < 0) return rejected(c)
  // Invalidate all old pairs before the external write, including on ambiguous failure.
  writeTokens(c)
  setCookie(c, recoveryCookie, '', { ...options, maxAge: 0 })
  try {
    const response = await authApi(c.env, 'user', {
      password: next, ...(previous && { current_password: previous }),
    }, current.tokens.access_token)
    if (!response.ok) {
      if (previous === undefined && (response.status === 401 || response.status === 403)) {
        const denial = z.object({ error_code: z.literal('insufficient_aal') })
        if (denial.safeParse(await response.json().catch(() => null)).success) {
          return c.json({ error: 'Self-service reset unavailable' }, 409)
        }
      }
      if (previous !== undefined) {
        return c.json({ error: 'Password update rejected', code: 'UPDATE_REJECTED' }, 400)
      }
      return rejected(c)
    }
    const result: unknown = await response.json()
    const changed = z.object({ id: z.literal(current.claims.sub) }).safeParse(result)
    if (!changed.success) return rejected(c)
    const { error } = await c.var.services.auth().admin.signOut(current.tokens.access_token, 'global')
    if (error) return unavailable(c)
    return c.body(null, 204)
  } finally {
    await account.account({ action: 'release', key })
  }
}

export const passwords = new Hono<WorkerEnv>()

passwords.post('/forgot-password', async c => {
  const input = forgot.safeParse(await c.req.json().catch(() => null))
  if (!input.success) return invalid(c)
  const blocked = await throttle(c, 'forgot', input.data.email)
  if (blocked) return blocked
  const redirect = recoveryRedirect(c.env)
  const verifier = crypto.randomUUID() + crypto.randomUUID()
  const key = await digest(verifier)
  const marker = c.env.SESSIONS.getByName('recovery:' + key)
  if (!await marker.change({ action: 'recovery', digest: key })) return unavailable(c)
  setCookie(c, recoveryCookie, verifier, { ...options, maxAge: recoveryLifetime })
  // Avoid revealing account existence through delivery failures or SMTP latency.
  c.executionCtx.waitUntil(sendRecovery(c.env, input.data.email, verifier, redirect).catch(() => undefined))
  return c.json({ message: 'If the account is eligible, a recovery email will be sent.' }, 202)
})

passwords.post('/reset-password', async c => {
  const input = reset.safeParse(await c.req.json().catch(() => null))
  if (!input.success) return invalid(c)
  const { code, newPassword } = input.data
  const verifier = getCookie(c, recoveryCookie)
  if (!verifier || !/^[a-f0-9-]{72}$/.test(verifier)) return rejected(c)
  const key = await digest(verifier)
  const blocked = await throttle(c, 'reset', key)
  if (blocked) return blocked
  // A short-lived, server-issued PKCE challenge can be consumed only once.
  const marker = c.env.SESSIONS.getByName('recovery:' + key)
  if (!await marker.change({ action: 'claim', digest: key })) return rejected(c)
  setCookie(c, recoveryCookie, '', { ...options, maxAge: 0 })
  const tokens = await exchange(c.env, code, verifier)
  if (!tokens) return rejected(c)
  let success = false
  try {
    const current = await session(c, tokens)
    if (!current || !await verifyIdentity(c, current) ||
        !current.claims.amr?.some(entry => entry.method === 'recovery') ||
        !await loadActiveProfile(c) || c.var.profile.role !== 'SUPER_ADMIN') return rejected(c)
    const result = await update(c, current, newPassword)
    success = result.status === 204
    return result
  } finally {
    if (!success) await c.var.services.auth().admin.signOut(tokens.access_token, 'local')
  }
})

passwords.post('/change-password', ...requireBusinessAccess, async c => {
  const input = change.safeParse(await c.req.json().catch(() => null))
  if (!input.success) return invalid(c)
  const current = c.var.session
  const now = Math.floor(Date.now() / 1000)
  // Only the loopback entry can set allowPasswordOnly. Pending factors
  // also block this exception. Never infer assurance from a recent AMR alone.
  const localUnenrolled = c.var.allowPasswordOnly && current.claims.aal === 'aal1' &&
    c.var.factors.length === 0
  const recent = current.claims.aal === 'aal2' && current.claims.amr?.some(({ method, timestamp }) =>
    ['totp', 'mfa/totp', 'mfa/phone', 'mfa/webauthn'].includes(method) &&
    timestamp <= now && now - timestamp <= 300)
  if (!localUnenrolled && !recent) {
    return c.json({ error: 'Recent MFA required', code: 'RECENT_MFA_REQUIRED' }, 403)
  }
  const blocked = await throttle(c, 'change', current.claims.sub)
  if (blocked) return blocked
  const { currentPassword, newPassword } = input.data
  // A password check in this request provides fresh reauthentication, even after JWT refresh.
  const { data, error } = await c.var.services.auth().signInWithPassword({
    email: c.var.verifiedEmail, password: currentPassword,
  })
  if (error?.status === 429) return c.json({ error: 'Too many requests' }, 429)
  if (error?.code === 'invalid_credentials') {
    return c.json({ error: 'Incorrect current password', code: 'INVALID_CURRENT_PASSWORD' }, 400)
  }
  if (error) return rejected(c)
  const { error: logoutError } = await c.var.services.auth().admin.signOut(data.session.access_token, 'local')
  if (logoutError) return unavailable(c)
  if (data.user.id !== current.claims.sub || !data.user.email_confirmed_at ||
      data.user.is_anonymous) return rejected(c)
  if (localUnenrolled && data.user.factors?.length) {
    return c.json({ error: 'Recent MFA required', code: 'RECENT_MFA_REQUIRED' }, 403)
  }
  return update(c, current, newPassword, currentPassword)
})
