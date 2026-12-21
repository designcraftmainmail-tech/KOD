import { cors } from 'hono/cors'
import type { MiddlewareHandler } from 'hono'
import { allowedOrigins, type WorkerEnv } from '../config/env.ts'

export const strictCors: MiddlewareHandler<WorkerEnv> = async (c, next) => {
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  const origins = allowedOrigins(c.env.ALLOWED_ORIGINS)
  const origin = c.req.header('Origin')
  if (origin !== undefined && !origins.includes(origin)) {
    return c.json({ error: 'Forbidden' }, 403)
  }

  return cors({
    origin: origins,
    credentials: true,
    allowMethods: ['GET', 'POST'],
    allowHeaders: ['Content-Type', 'X-CSRF-Protection'],
  })(c, next)
}
