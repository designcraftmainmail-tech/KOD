import { sql } from 'drizzle-orm'
import { boolean, check, pgPolicy, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { authUsers } from 'drizzle-orm/supabase'

export const kod = pgSchema('kod')
export const profileRole = kod.enum('profile_role', ['SUPER_ADMIN'])

export const profiles = kod.table('profiles', {
  id: uuid('id').primaryKey().references(() => authUsers.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  role: profileRole('role').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('profiles_name_required', sql`${table.fullName} ~ '[^[:space:]]'`),
  pgPolicy('runtime_own_active_profile', {
    for: 'select',
    to: 'kod_runtime',
    using: sql`is_active AND id = nullif(current_setting('kod.user_id', true), '')::uuid`,
  }),
]).enableRLS()
