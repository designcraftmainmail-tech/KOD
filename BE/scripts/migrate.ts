import { readFileSync } from 'node:fs'
import process from 'node:process'
import { URL } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { poolerUrl } from '../src/config/pooler.ts'

async function applyMigrations() {
  const url = poolerUrl('kod_migrator').parse(process.env.MIGRATION_DATABASE_URL)
  const ca = readFileSync(new URL('../supabase-ca.crt', import.meta.url), 'utf8')
  const client = postgres(url, {
    ssl: { ca, rejectUnauthorized: true },
    max: 1,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => undefined,
  })
  try {
    const rows = await client`
      SELECT 1 AS ok FROM pg_catalog.pg_roles
      WHERE rolname = current_user AND current_user = 'kod_migrator'
        AND session_user = current_user
        AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
    `
    if (rows[0]?.ok !== 1) throw new Error('Unexpected migration role')
    await migrate(drizzle(client), { migrationsFolder: './drizzle' })
  } finally {
    await client.end({ timeout: 2 })
  }
}

try {
  await applyMigrations()
  console.log('Migrations complete.')
} catch {
  console.error('Migration failed. Check migration configuration, TLS, privileges and database logs.')
  process.exitCode = 1
}
