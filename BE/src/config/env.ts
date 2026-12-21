import { z } from 'zod'
import { createAuth } from './supabase.ts'
import { withDatabase } from '../db/client.ts'
import { getActiveProfile } from '../db/profile.ts'
import type { Guard } from '../auth/state.ts'
import type { Session } from '../auth/session.ts'

export type WorkerEnv = {
  Bindings: {
    ALLOWED_ORIGINS?: string
    SUPABASE_URL?: string
    SUPABASE_PUBLISHABLE_KEY?: string
    DATABASE_URL?: string
    LOGIN_LIMIT?: RateLimit
    PASSWORD_LIMIT?: RateLimit
    MFA_LIMIT?: RateLimit
    MFA_REQUIRED?: string
    RECOVERY_REDIRECT_URL?: string
    SESSIONS: { getByName(name: string): Guard }
  }
  Variables: {
    allowPasswordOnly: boolean
    services: ReturnType<typeof createServices>
    session: Session
    verifiedEmail: string
    factors: { id: string; status: string; factor_type: string; friendly_name?: string }[]
    profile: { id: string; fullName: string; role: string }
  }
}

const mfaSetting = z.enum(['true', 'false']).default('true')

export function allowPasswordOnly(runtime: 'local' | 'deployed', value: unknown) {
  const setting = mfaSetting.parse(value)
  return runtime === 'local' && setting === 'false'
}

export function createServices(env: WorkerEnv['Bindings']) {
  return {
    auth: () => createAuth(env),
    activeProfile: (verifiedId: string): Promise<WorkerEnv['Variables']['profile'] | null> =>
      getActiveProfile(env, verifiedId),
    database: <T>(run: Parameters<typeof withDatabase<T>>[1]) =>
      withDatabase(env.DATABASE_URL, run),
  }
}

export function allowedOrigins(value: unknown): string[] {
  return z.string().min(1).parse(value).split(',').map((entry) => {
    const origin = entry.trim()
    const url = new URL(origin)
    const local = ['localhost', '127.0.0.1'].includes(url.hostname)
    if (
      url.origin !== origin ||
      origin.includes('*') ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))
    ) {
      throw new Error('Invalid origin configuration')
    }
    return origin
  })
}
