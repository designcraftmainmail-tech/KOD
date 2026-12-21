import { Hono, type Context } from 'hono'
import { z } from 'zod'
import type { WorkerEnv } from '../config/env.ts'
import { authApi } from '../config/supabase.ts'
import { digest, session, writeTokens } from '../auth/session.ts'
import {
  authenticate, requireActiveProfile, requireSuperAdmin, verifyIdentity, loadActiveProfile,
} from '../middleware/auth.ts'

type Ctx = Context<WorkerEnv>
const name = 'KOD Authenticator'
const empty = z.strictObject({})
const proof = z.strictObject({ challengeId: z.uuid(), code: z.string().regex(/^[0-9]{6}$/) })
const enrollment = z.object({
  id: z.uuid(), type: z.literal('totp'),
  totp: z.object({
    secret: z.string().regex(/^[A-Z2-7]{16,128}={0,6}$/),
    qr_code: z.string().max(500000).regex(/<svg[\s>]/),
  }),
})
const challenge = z.object({ id: z.uuid(), expires_at: z.number().int().positive() })
const pair = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1) })
const invalid = (c: Ctx) => c.json({ error: 'Invalid request' }, 400)
const expired = (c: Ctx) => c.json({ error: 'Challenge unavailable' }, 409)
const unavailable = (c: Ctx) => c.json({ error: 'Verification unavailable' }, 503)
function limited(c: Ctx) {
  c.header('Retry-After', '60')
  return c.json({ error: 'Too many requests' }, 429)
}

function factors(c: Ctx) {
  const confirmed = c.var.factors.filter(f => f.status === 'verified')
  const verified = confirmed.find(f => f.factor_type === 'totp')
  const pending = c.var.factors.find(f =>
    f.factor_type === 'totp' && f.status === 'unverified' && f.friendly_name === name)
  return { verified, pending, hasVerified: confirmed.length > 0 }
}

function selected(c: Ctx) {
  const { verified, pending, hasVerified } = factors(c)
  return hasVerified ? verified : pending
}

export const mfa = new Hono<WorkerEnv>()

mfa.use('*', authenticate, requireActiveProfile, requireSuperAdmin, async (c, next) => {
  const limiter = c.env.MFA_LIMIT
  if (!limiter) return unavailable(c)
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown'
  const action = c.req.path.split('/').at(-1) ?? ''
  for (const [kind, value] of [['ip', ip], ['account', c.var.profile.id]] as const) {
    const key = action + ':' + kind + ':' + await digest(value)
    if (!(await limiter.limit({ key })).success) return limited(c)
  }
  if (c.req.method === 'POST' && action !== 'verify' &&
      !empty.safeParse(await c.req.json().catch(() => null)).success) return invalid(c)
  if (action !== 'enroll' && action !== 'verify') return next()

  // Serialize factor changes across devices without advancing the password cutoff.
  const lock = c.env.SESSIONS.getByName('mfa-write:' + c.var.profile.id)
  const expected = await lock.account({ action: 'read' })
  const key = crypto.randomUUID()
  if (expected < 0 || await lock.account({ action: 'lock', key, expected }) < 0) return expired(c)
  try {
    // Another device may have completed enrollment before lock acquisition.
    if (!await verifyIdentity(c, c.var.session)) return c.json({ error: 'Unauthorized' }, 401)
    await next()
  } finally {
    await lock.account({ action: 'release', key })
  }
})

mfa.get('/status', c => {
  const { verified, pending, hasVerified } = factors(c)
  const aal = c.var.session.claims.aal
  if (hasVerified && !verified) return c.json({ error: 'Authenticator unavailable' }, 403)
  return c.json({ aal, mode: verified ? 'verify' : pending ? 'restart' : 'enroll' })
})

mfa.post('/enroll', async c => {
  const current = c.var.session
  const { hasVerified, pending } = factors(c)
  if (hasVerified || current.claims.aal !== 'aal1') return expired(c)
  const now = Math.floor(Date.now() / 1000)
  if (!current.claims.amr?.some(entry => entry.method === 'password' &&
      entry.timestamp <= now && now - entry.timestamp <= 600)) {
    return c.json({ error: 'Fresh login required' }, 403)
  }
  const jwt = current.tokens.access_token
  // Only our unconfirmed setup may be restarted. Supabase also forbids
  // AAL1 deletion of verified factors. Never accept a client factor ID.
  if (pending) {
    const removed = await authApi(c.env, 'factors/' + z.uuid().parse(pending.id), null, jwt)
    if (!removed.ok) return removed.status === 429 ? limited(c) : expired(c)
  }
  const result = await authApi(c.env, 'factors', {
    factor_type: 'totp', issuer: 'KOD', friendly_name: name,
  }, jwt)
  if (!result.ok) return result.status === 429 ? limited(c) : unavailable(c)
  const parsed = enrollment.safeParse(await result.json())
  if (!parsed.success) return unavailable(c)
  const { id, totp } = parsed.data
  if (!await current.guard.change({ action: 'setup', factor: id, digest: current.digest })) return expired(c)
  // The browser renders this data only as an image, never as markup.
  return c.json({
    qrCode: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(totp.qr_code),
    secret: totp.secret,
  })
})

mfa.post('/challenge', async c => {
  const current = c.var.session
  const factor = selected(c)
  if (!factor) return expired(c)
  const id = z.uuid().parse(factor.id)
  const result = await authApi(c.env, 'factors/' + id + '/challenge', {}, current.tokens.access_token)
  if (!result.ok) return result.status === 429 ? limited(c) : unavailable(c)
  const parsed = challenge.safeParse(await result.json())
  if (!parsed.success) return unavailable(c)
  const expires = Math.min(parsed.data.expires_at * 1000, Date.now() + 120000)
  if (expires <= Date.now() || !await current.guard.change({
    action: 'challenge', digest: current.digest, enrolling: factor.status !== 'verified',
    challenge: { id: parsed.data.id, factor: id, expires },
  })) return expired(c)
  return c.json({ challengeId: parsed.data.id, expiresAt: expires })
})

mfa.post('/verify', async c => {
  const input = proof.safeParse(await c.req.json().catch(() => null))
  if (!input.success) return invalid(c)
  const old = c.var.session
  const factor = selected(c)
  if (!factor) return expired(c)
  const id = z.uuid().parse(factor.id)
  const { challengeId, code } = input.data
  if (!await old.guard.change({ action: 'verify', id: challengeId, factor: id, digest: old.digest })) {
    return expired(c)
  }

  let rotated = false
  let issued: string | undefined
  let retry = false
  try {
    const response = await authApi(c.env, 'factors/' + id + '/verify', {
      challenge_id: challengeId, code,
    }, old.tokens.access_token)
    if (!response.ok) {
      retry = response.status >= 400 && response.status < 500
      if (response.status === 429) return limited(c)
      return retry ? c.json({ error: 'Invalid or expired code' }, 400) : unavailable(c)
    }
    const tokens = pair.safeParse(await response.json())
    if (!tokens.success) return unavailable(c)
    issued = tokens.data.access_token
    const elevated = await session(c, tokens.data)
    if (!elevated || elevated.claims.aal !== 'aal2' ||
        elevated.claims.sub !== old.claims.sub || elevated.cutoff !== old.cutoff ||
        elevated.claims.session_id !== old.claims.session_id ||
        elevated.tokens.refresh_token === old.tokens.refresh_token ||
        !await verifyIdentity(c, elevated) || !await loadActiveProfile(c) ||
        c.var.profile.role !== 'SUPER_ADMIN' ||
        !c.var.factors.some(f => f.id === id && f.status === 'verified' && f.factor_type === 'totp') ||
        !await old.guard.change({ action: 'rotate', digest: old.digest, next: elevated.digest })) {
      return c.json({ error: 'Sign in again' }, 401)
    }
    rotated = true
    writeTokens(c, tokens.data)
    return c.json({ aal: 'aal2', mfaRequired: false })
  } finally {
    if (retry) {
      await old.guard.change({ action: 'retry', digest: old.digest })
    } else if (!rotated) {
      writeTokens(c)
      await old.guard.change({ action: 'close', digest: old.digest })
      await c.var.services.auth().admin.signOut(issued ?? old.tokens.access_token, 'local')
    }
  }
})
