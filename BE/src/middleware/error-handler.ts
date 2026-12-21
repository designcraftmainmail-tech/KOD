import type { ErrorHandler, NotFoundHandler } from 'hono'
import type { WorkerEnv } from '../config/env'

export const handleError: ErrorHandler<WorkerEnv> = (_error, c) => {
  c.header('Cache-Control', 'no-store')
  return c.json({ error: 'Internal server error' }, 500)
}

export const handleNotFound: NotFoundHandler<WorkerEnv> = (c) =>
  c.json({ error: 'Not found' }, 404)
