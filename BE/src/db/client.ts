import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { poolerUrl } from '../config/pooler.ts'

const runtimeUrl = poolerUrl('kod_runtime')

export async function withDatabase<T>(
  value: unknown,
  run: (db: PostgresJsDatabase) => Promise<T>,
  trustedCa?: string,
): Promise<T> {
  const client = postgres(runtimeUrl.parse(value), {
    ssl: trustedCa ? { ca: trustedCa, rejectUnauthorized: true } : 'verify-full',
    prepare: false,
    max: 1,
    connect_timeout: 10,
    fetch_types: false,
    onnotice: () => undefined,
  })
  try {
    return await run(drizzle(client))
  } finally {
    await client.end({ timeout: 2 })
  }
}
