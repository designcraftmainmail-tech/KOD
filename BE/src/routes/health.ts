import { Hono } from 'hono'
import type { WorkerEnv } from '../config/env'

export const health = new Hono<WorkerEnv>().get('/', (c) =>
  c.json({ status: 'ok' }),
)
