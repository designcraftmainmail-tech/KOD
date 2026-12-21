import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const authConfig = z.object({
  SUPABASE_URL: z.string().regex(/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/),
  SUPABASE_PUBLISHABLE_KEY: z.string().regex(/^sb_publishable_[\w-]{20,}$/),
})

// workerd supports manual redirect handling. Never forward Auth credentials
// to a redirect destination, or pass provider diagnostics to the SDK.
export const authFetch: typeof fetch = async (input, init) => {
  try {
    const response = await fetch(input, {
      ...init,
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    })
    if (response.status < 300 || response.status >= 400) return response
    await response.body?.cancel()
  } catch {
    // Return the same sanitized failure for network and redirect errors.
  }
  return new Response(null, { status: 503 })
}

export function authApi(bindings: unknown, path: string, body: object | null, jwt?: string) {
  const config = authConfig.parse(bindings)
  const url = new URL('/auth/v1/' + path, config.SUPABASE_URL)
  return authFetch(url, {
    method: body === null ? 'DELETE' : path === 'user' ? 'PUT' : 'POST',
    headers: {
      apikey: config.SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      ...(jwt && { Authorization: 'Bearer ' + jwt }),
    },
    ...(body && { body: JSON.stringify(body) }),
  })
}

export function createAuth(bindings: unknown) {
  const config = authConfig.parse(bindings)
  return createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: authFetch },
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  }).auth
}
