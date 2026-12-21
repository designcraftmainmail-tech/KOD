import { Hono } from 'hono'
import { allowPasswordOnly, createServices, type WorkerEnv } from './config/env.ts'
import { strictCors } from './middleware/cors.ts'
import { handleError, handleNotFound } from './middleware/error-handler.ts'
import { health } from './routes/health.ts'
import { auth } from './routes/auth.ts'
import { csrf, requireBusinessAccess } from './middleware/auth.ts'

export function createApp(services = createServices, runtime: 'local' | 'deployed' = 'deployed') {
  const app = new Hono<WorkerEnv>()
  app.onError(handleError)
  app.notFound(handleNotFound)
  app.use('*', strictCors)
  app.use('/api/*', csrf, (c, next) => {
    c.set('allowPasswordOnly', allowPasswordOnly(runtime, c.env.MFA_REQUIRED))
    c.set('services', services(c.env))
    return next()
  })
  app.route('/api/health', health)
  app.route('/api/auth', auth)
  // Register future business routes below this gate.
  app.use('/api/*', ...requireBusinessAccess)
  return app
}

