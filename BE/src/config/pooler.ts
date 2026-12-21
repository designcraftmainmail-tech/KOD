import { z } from 'zod'

export function poolerUrl(role: 'kod_runtime' | 'kod_migrator') {
  const port = role === 'kod_runtime' ? '6543' : '5432'
  return z.string().refine((value) => {
    if (!URL.canParse(value) || /[\s?#]/.test(value)) return false
    const url = new URL(value)
    const [login, project, ...extra] = url.username.split('.')
    return ['postgresql:', 'postgres:'].includes(url.protocol) &&
      login === role && project !== undefined && /^[a-z0-9]+$/.test(project) &&
      extra.length === 0 && url.password.length > 0 &&
      /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) &&
      url.port === port && url.pathname === '/postgres'
  }, 'Invalid Supabase pooler configuration')
}
