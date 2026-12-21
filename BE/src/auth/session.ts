import { getCookie, setCookie } from 'hono/cookie'
import type { Context } from 'hono'
import { z } from 'zod'
import type { WorkerEnv } from '../config/env.ts'
import { lifetime } from './state.ts'

type Ctx = Context<WorkerEnv>
export type Tokens = { access_token: string; refresh_token: string }
const access = '__Host-kod-access'
const refresh = '__Host-kod-refresh'
const options = { path: '/', secure: true, httpOnly: true, sameSite: 'Strict' } as const
const claims = z.object({
  session_id: z.uuid(), sub: z.uuid(), exp: z.number().int().positive(),
  aal: z.enum(['aal1', 'aal2']),
  amr: z.array(z.object({ method: z.string(), timestamp: z.number() })).optional(),
})

export async function digest(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function readTokens(c: Ctx) {
  const access_token = getCookie(c, access)
  const refresh_token = getCookie(c, refresh)
  if (access_token && refresh_token) return { access_token, refresh_token }
}

export function writeTokens(c: Ctx, tokens?: Tokens) {
  const opts = { ...options, maxAge: tokens ? lifetime : 0 }
  setCookie(c, access, tokens?.access_token ?? '', opts)
  setCookie(c, refresh, tokens?.refresh_token ?? '', opts)
}

// Decoding alone grants no access. The pair must match server state and
// Supabase /user must validate this exact JWT before using its claims.
export async function session(c: Ctx, tokens = readTokens(c)) {
  if (!tokens || tokens.access_token.length > 3900 || tokens.refresh_token.length > 3900) return
  const parts = tokens.access_token.split('.')
  if (parts.length !== 3 || !parts[1]) return
  let payload: unknown
  try {
    const binary = atob(parts[1].replaceAll('-', '+').replaceAll('_', '/'))
    payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, ch => ch.charCodeAt(0))))
  } catch {
    return
  }
  const result = claims.safeParse(payload)
  if (!result.success) return
  const account = c.env.SESSIONS.getByName('account:' + result.data.sub)
  const cutoff = await account.account({ action: 'read' })
  if (cutoff < 0) return
  const key = cutoff ? String(cutoff) + ':' + result.data.session_id : result.data.session_id
  const guard = c.env.SESSIONS.getByName(key)
  const fingerprint = await digest(JSON.stringify([tokens.access_token, tokens.refresh_token]))
  return { tokens, claims: result.data, guard, digest: fingerprint, account, cutoff }
}
export type Session = NonNullable<Awaited<ReturnType<typeof session>>>
