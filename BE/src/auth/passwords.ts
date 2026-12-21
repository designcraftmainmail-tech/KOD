import { z } from 'zod'
import { authApi } from '../config/supabase.ts'
import { allowedOrigins, type WorkerEnv } from '../config/env.ts'
import { digest } from './session.ts'

type Env = WorkerEnv['Bindings']

export function recoveryRedirect(env: Env) {
  const target = env.RECOVERY_REDIRECT_URL
  const origins = allowedOrigins(env.ALLOWED_ORIGINS)
  if (!target || !origins.some(origin => target === origin + '/reset-password')) {
    throw new Error('Missing or invalid recovery redirect')
  }
  return target
}

// Explicit Auth calls keep PKCE and the exact bearer session server-side.
// Never forward request headers, follow redirects or return provider diagnostics.
async function authRequest(env: Env, path: string, body: object) {
  const response = await authApi(env, path, body)
  if (!response.ok) return null
  const data: unknown = await response.json()
  return data
}

export async function sendRecovery(env: Env, email: string, verifier: string, redirect: string) {
  const hash = await digest(verifier)
  const bytes = Uint8Array.from(hash.match(/../g) ?? [], pair => parseInt(pair, 16))
  const challenge = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  await authRequest(env, 'recover?redirect_to=' + encodeURIComponent(redirect), {
    email, code_challenge: challenge, code_challenge_method: 's256',
  })
}

const bearer = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1) })

export async function exchange(env: Env, code: string, verifier: string) {
  const result = bearer.safeParse(await authRequest(env, 'token?grant_type=pkce', {
    auth_code: code, code_verifier: verifier,
  }))
  return result.success ? result.data : null
}

