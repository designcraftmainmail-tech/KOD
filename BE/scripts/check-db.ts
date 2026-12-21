import process from 'node:process'
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { sql } from 'drizzle-orm'
import { withDatabase } from '../src/db/client.ts'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Configure BE/.dev.vars.')
  process.exitCode = 1
} else {
  try {
    const ca = readFileSync(new URL('../supabase-ca.crt', import.meta.url), 'utf8')
    await withDatabase(process.env.DATABASE_URL, async (db) => {
      const rows = await db.execute(sql`
        select 1 as ok from pg_catalog.pg_roles
        where rolname = current_user and current_user = 'kod_runtime'
          and session_user = current_user
          and not (rolsuper or rolbypassrls or rolcreatedb or rolcreaterole or rolreplication)
      `)
      if (rows[0]?.ok !== 1) throw new Error('Role check failed')
    }, ca)
    console.log('Database connectivity and basic runtime role checks passed.')
  } catch {
    console.error('Database check failed. Check the URL, TLS, connectivity and role permissions.')
    process.exitCode = 1
  }
}
