import { Hono, type Context, type MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import type { WorkerEnv } from '../config/env.ts'
import { authenticate, loadActiveProfile, needsBusinessMfa, requireActiveProfile, requireSuperAdmin, verifyIdentity } from '../middleware/auth.ts'
import { digest, session, writeTokens, type Session, type Tokens } from '../auth/session.ts'
import { passwords } from './passwords.ts'
import { mfa } from './mfa.ts'

type Ctx = Context<WorkerEnv>
const loginInput = z.strictObject({
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(1024),
})
const empty = z.strictObject({})
const invalid = (c: Ctx) => c.json({ error: 'Invalid request' }, 400)
const denied = (c: Ctx) => c.json({ error: 'Invalid credentials' }, 401)
const unauthorized = (c: Ctx) => c.json({ error: 'Unauthorized' }, 401)
const limited = (c: Ctx) => {
  c.header('Retry-After', '60')
  return c.json({ error: 'Too many requests' }, 429)
}

const validate: MiddlewareHandler<WorkerEnv> = (c, next) => {
  if (new URL(c.req.url).search) return Promise.resolve(invalid(c))
  if (c.req.method === 'POST' && !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(c.req.header('Content-Type') ?? '')) {
    return Promise.resolve(c.json({ error: 'JSON required' }, 415))
  }
  return next()
}

async function json(c: Ctx): Promise<unknown> {
  try {
    return await c.req.json()
  } catch {
    return null
  }
}

async function revoke(c: Ctx, tokens: Tokens) {
  const { error } = await c.var.services.auth().admin.signOut(tokens.access_token, 'local')
  return !error
}

async function close(c: Ctx, current: Session) {
  if (!await current.guard.change({ action: 'close', digest: current.digest })) return true
  if (current.claims.exp * 1000 > Date.now()) return revoke(c, current.tokens)
  // Supabase requires a current access token to revoke the refresh family.
  const { data, error } = await c.var.services.auth().refreshSession(current.tokens)
  if (error || !data.session) return false
  return revoke(c, data.session)
}

async function authorized(c: Ctx, current: Session) {
  return await verifyIdentity(c, current) && await loadActiveProfile(c) &&
    c.var.profile.role === 'SUPER_ADMIN'
}

function status(c: Ctx) {
  const aal = c.var.session.claims.aal
  return c.json({ aal, mfaRequired: needsBusinessMfa(c) })
}

export const auth = new Hono<WorkerEnv>()
auth.use('*', validate, bodyLimit({ maxSize: 8192, onError: (c) => c.json({ error: 'Request too large' }, 413) }))
auth.route('/', passwords)
auth.route('/mfa', mfa)

auth.post('/login', async (c) => {
  const limiter = c.env.LOGIN_LIMIT
  if (!limiter) return c.json({ error: 'Service unavailable' }, 503)
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown'
  if (!(await limiter.limit({ key: 'ip:' + await digest(ip) })).success) return limited(c)
  const input = loginInput.safeParse(await json(c))
  if (!input.success) return invalid(c)
  if (!(await limiter.limit({ key: 'email:' + await digest(input.data.email) })).success) return limited(c)
  const started = Date.now()
  const { data, error } = await c.var.services.auth().signInWithPassword(input.data)
  if (error?.status === 429) return limited(c)
  if (error && (!error.status || error.status >= 500)) {
    return c.json({ error: 'Service unavailable' }, 503)
  }
  if (error) return denied(c)
  const tokens = data.session
  let accepted = false
  try {
    const current = await session(c, tokens)
    if (!current || current.cutoff >= started || !await authorized(c, current)) return denied(c)
    const previous = await session(c)
    if (previous) await close(c, previous)
    if (!await current.guard.change({ action: 'open', digest: current.digest })) return denied(c)
    writeTokens(c, tokens)
    accepted = true
    return status(c)
  } finally {
    if (!accepted) await revoke(c, tokens)
  }
})

auth.post('/refresh', async (c) => {
  if (!empty.safeParse(await json(c)).success) return invalid(c)
  const old = await session(c)
  // Reject stale cookies without overwriting a concurrent winner's Set-Cookie.
  if (!old || !await old.guard.change({ action: 'claim', digest: old.digest })) return unauthorized(c)
  let issued: Tokens | undefined
  let accepted = false
  try {
    const { data, error } = await c.var.services.auth().refreshSession(old.tokens)
    if (error || !data.session) return unauthorized(c)
    issued = data.session
    const current = await session(c, issued)
    if (!current || current.claims.aal !== old.claims.aal ||
        current.cutoff !== old.cutoff || current.claims.session_id !== old.claims.session_id ||
        current.claims.sub !== old.claims.sub || issued.refresh_token === old.tokens.refresh_token ||
        !await authorized(c, current)) return unauthorized(c)
    if (!await old.guard.change({ action: 'rotate', digest: old.digest, next: current.digest })) {
      return unauthorized(c)
    }
    writeTokens(c, issued)
    accepted = true
    return status(c)
  } finally {
    if (!accepted) {
      writeTokens(c)
      await old.guard.change({ action: 'close', digest: old.digest })
      if (issued) await revoke(c, issued)
    }
  }
})

auth.post('/logout', async (c) => {
  if (!empty.safeParse(await json(c)).success) return invalid(c)
  writeTokens(c)
  const current = await session(c)
  if (current && !await close(c, current)) return c.json({ error: 'Revocation unavailable' }, 503)
  return c.body(null, 204)
})

auth.get('/me', authenticate, requireActiveProfile, requireSuperAdmin, (c) => {
  if (needsBusinessMfa(c)) return status(c)
  const { id, fullName, role } = c.var.profile
  return c.json({ aal: c.var.session.claims.aal, mfaRequired: false, profile: { id, fullName, role } })
})
