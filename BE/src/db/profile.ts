import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { WorkerEnv } from '../config/env'
import { withDatabase } from './client.ts'
import { profiles } from './schema/profiles.ts'

export async function getActiveProfile(env: WorkerEnv['Bindings'], verifiedId: string) {
  const id = z.uuid().parse(verifiedId)
  const project = new URL(env.SUPABASE_URL ?? '').hostname.split('.')[0]
  if (!project || new URL(env.DATABASE_URL ?? '').username !== `kod_runtime.${project}`) {
    throw new Error('Supabase project mismatch')
  }

  return withDatabase(env.DATABASE_URL, (db) => db.transaction(async (tx) => {
    // The pooler pins the connection only for this transaction.
    await tx.execute(sql`select set_config('kod.user_id', ${id}, true)`)
    const [profile] = await tx.select({
      id: profiles.id,
      fullName: profiles.fullName,
      role: profiles.role,
    }).from(profiles).where(eq(profiles.id, id))
    return profile ?? null
  }))
}
