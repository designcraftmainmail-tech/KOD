import type { Context, MiddlewareHandler } from 'hono'
import type { WorkerEnv } from '../config/env.ts'
import { session, type Session } from '../auth/session.ts'

type Middleware = MiddlewareHandler<WorkerEnv>
type Ctx = Context<WorkerEnv>

export const csrf: Middleware = (c, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) return next()
  // strictCors already matched the exact Origin against the allowlist.
  if (!c.req.header('Origin') || c.req.header('X-CSRF-Protection') !== '1' ||
      c.req.header('Sec-Fetch-Site') === 'cross-site') {
    return Promise.resolve(c.json({ error: 'Forbidden' }, 403))
  }
  return next()
}

export async function verifyIdentity(c: Ctx, current: Session) {
  const { claims, tokens } = current
  if (claims.exp * 1000 <= Date.now()) return false
  const { data, error } = await c.var.services.auth().getUser(tokens.access_token)
  if (error || data.user.id !== claims.sub || !data.user.email_confirmed_at ||
      !data.user.email || data.user.is_anonymous) return false
  c.set('session', current)
  c.set('verifiedEmail', data.user.email)
  c.set('factors', data.user.factors ?? [])
  return true
}

export async function loadActiveProfile(c: Ctx) {
  const id = c.var.session.claims.sub
  const profile = await c.var.services.activeProfile(id)
  if (!profile || profile.id !== id) return false
  c.set('profile', profile)
  return true
}

export const authenticate: Middleware = async (c, next) => {
  const current = await session(c)
  if (!current || !await current.guard.change({ action: 'check', digest: current.digest }) ||
      !await verifyIdentity(c, current)) return c.json({ error: 'Unauthorized' }, 401)
  return next()
}

export const requireActiveProfile: Middleware = async (c, next) => {
  if (!await loadActiveProfile(c)) return c.json({ error: 'Forbidden' }, 403)
  return next()
}

export const requireSuperAdmin: Middleware = (c, next) =>
  c.var.profile.role === 'SUPER_ADMIN' ? next() : Promise.resolve(c.json({ error: 'Forbidden' }, 403))

export const requireMfa: Middleware = (c, next) =>
  c.var.session.claims.aal === 'aal2' ? next() : Promise.resolve(c.json({ error: 'MFA required' }, 403))

export function needsBusinessMfa(c: Ctx) {
  return c.var.session.claims.aal !== 'aal2' && !c.var.allowPasswordOnly
}

const businessMfa: Middleware = (c, next) => needsBusinessMfa(c) ? requireMfa(c, next) : next()
const admin = [authenticate, requireActiveProfile, requireSuperAdmin] as const
export const requireBusinessAccess = [...admin, businessMfa] as const
export const requireSecurityAccess = [...admin, requireMfa] as const
