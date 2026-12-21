# KOD backend

Use Node 24 and pnpm from BE. See [Step 4 authentication](AUTH.md) for
the API contract, local TLS setup and production prerequisites. See
[Step 5 password management](PASSWORDS.md) for email delivery and recovery.
The two-field reset form uses only the one-time PKCE recovery session.
Supabase requires AAL2 for password updates on MFA-enabled accounts.
An AAL1 recovery link alone cannot reset those accounts. See the
[provider limitation](PASSWORDS.md#provider-limitation) before rollout.
Reset and change share [password validation](PASSWORDS.md#password-rules).
Open **Avatar → Profile → Change password** for the
[authenticated flow and manual checks](PASSWORDS.md#change-password-from-the-profile-menu).
Run `pnpm test` with FE and BE checked out side by side to compare the
frontend validator against both password endpoints using synthetic inputs.

Run `pnpm install --frozen-lockfile` and
`pnpm dev`. Preserve any existing .dev.vars and add missing entries from
.dev.vars.example. Never put database credentials in FE or VITE variables.

## Supabase setup

1. In the [project dashboard](https://supabase.com/dashboard), open Connect.
   Copy the HTTPS project URL and the sb_publishable_ key from API Keys.
   Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in .dev.vars. Use the
   default project domain. No service key is required.
2. Ask the project administrator to provision two independent PostgreSQL
   LOGIN roles, kod_runtime and kod_migrator, with different random passwords.
   Use the database role manager or an approved secure administrator session.
   Neither role should have administrative memberships, SUPERUSER, CREATEDB,
   CREATEROLE, REPLICATION or BYPASSRLS. Review inherited and PUBLIC grants.
   Runtime needs CONNECT to postgres. The profiles migration grants its
   limited read permissions. Never make runtime a member of the owner role.
3. In Connect select the shared transaction pooler. Copy its hostname,
   retain the project reference after the username dot, replace postgres
   before that dot with kod_runtime, and supply that role's password.
   Percent-encode the password component locally. Use port 6543 and /postgres
   without query parameters. Set DATABASE_URL in .dev.vars.
4. For migration tooling, use the shared session pooler on 5432 with
   kod_migrator and its own password. Follow .migration.env.example and
   store MIGRATION_DATABASE_URL only in .migration.env or a restricted
   migration job. Never supply this binding to Wrangler. Drizzle Kit targets
   schema files under src/db/schema and writes migrations to drizzle.
5. Run `pnpm db:check` for a read-only connection and basic role check.
   A shell DATABASE_URL takes precedence over the local file. This command
   uses Node. It does not verify Worker network access, grants, or RLS.
   The health route only reports liveness. Auth and database settings are
   validated when their respective services are requested.

The Node probe trusts the [public Supabase Root 2021 CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt)
in supabase-ca.crt only for PostgreSQL. Refresh it on CA rotation or before
26 April 2031. Worker sockets use Cloudflare's trust store. Verify the
pooler handshake from the target Worker environment before rollout.

For future deployments store DATABASE_URL as a Worker secret. Configure
the other runtime bindings separately, including exact ALLOWED_ORIGINS.

## Step 3 — private profiles and initial Super Admin

### 1. Close public registration

In the correct Supabase project, open Authentication → Sign In / Providers.
Under User Signups turn off **Allow new users to sign up** and **Allow
anonymous sign-ins**. Save, reload and verify both toggles. Review existing
users and outstanding invitations. Disabling signup does not revoke existing
sessions. See [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration).
Never assign privileges automatically on signup or from user metadata.

### 2. Prepare a controlled migration window

Complete the session pooler setup above. Use a restricted workstation or
secret manager. Check the project reference against the intended project.
Remove any stale MIGRATION_DATABASE_URL shell override. Keep .migration.env
out of the Worker and Git. No runtime secret is needed for migrations.

Run `pnpm db:validate` from BE and review [0000_profiles.sql](drizzle/0000_profiles.sql).
Keep kod and drizzle out of the Data API exposed schemas. Confirm kod does
not already exist, the migration journal is dedicated to this backend, and
the dashboard SQL Editor role postgres has BYPASSRLS. Review default grants
and memberships for both roles. Use a backup and an approved change window.

The dashboard postgres role can reference auth.users.id but cannot grant
that privilege or auth schema access to the migrator. Do not grant broad
Auth access. For this project's first migration, use the SQL Editor flow
below instead of running db:migrate against an empty database.

### 3. Bootstrap once as postgres in Supabase SQL Editor

After approval, confirm that the dashboard role is postgres and that the
target database is the correct project. Both schemas must be absent. If
the following privilege is missing, grant only this one before the window.

```sql
GRANT CREATE ON DATABASE postgres TO kod_migrator;
```

Run the entire [one-time transaction](scripts/step-3-supabase.sql) once.
It relies on postgres having ADMIN OPTION on kod_migrator. Inside the
transaction postgres temporarily inherits and can assume kod_migrator.
The migrator owns the schemas and profiles. Only postgres adds the Auth FK.
The transaction records the reviewed 0000_profiles.sql hash and timestamp,
removes the transaction-specific membership grant, preserves the original
administrative membership and revokes database CREATE before commit.
Never run both bootstrap paths or edit the journal manually.

If execution fails, roll back any open transaction and revoke the prior
CREATE grant as postgres. Check the three flags below. All should be false
afterward. No Auth grants were effective on this project.

```sql
REVOKE CREATE ON DATABASE postgres FROM kod_migrator;
```

```sql
SELECT has_database_privilege('kod_migrator', 'postgres', 'CREATE') AS schema_creation,
       has_schema_privilege('kod_migrator', 'auth', 'USAGE') AS auth_usage,
       has_column_privilege('kod_migrator', 'auth.users', 'id', 'REFERENCES') AS user_fk;
```

Keep the owner login protected between deployments. Review the live result
as postgres. Expect both RLS flags true, one SELECT policy scoped to
kod_runtime, no API role access and no runtime writes.

```sql
SELECT relrowsecurity, relforcerowsecurity FROM pg_class
WHERE oid = 'kod.profiles'::regclass;
SELECT policyname, roles, cmd, qual FROM pg_policies
WHERE schemaname = 'kod' AND tablename = 'profiles';
SELECT grantee, column_name, privilege_type FROM information_schema.column_privileges
WHERE table_schema = 'kod' AND table_name = 'profiles'
  AND grantee IN ('PUBLIC','anon','authenticated','service_role','kod_runtime');
```

### 4. Provision the first administrator manually

In Authentication → Users choose Add user → Create new user. Verify the
intended administrator's email independently. Use Supabase Auth to manage
the password and complete confirmation securely. Copy the new
user's UUID. Never promote an existing account solely by matching an email.

In the SQL Editor as postgres, replace both placeholders. Confirm the UUID
and email in Users before running this once. Require exactly one returned
row. A missing row means the account is absent, unconfirmed or anonymous.
Do not upsert over a disabled account. After provisioning, supervise the
first password login and mandatory TOTP setup immediately. Anyone with
the password before first enrollment could register the first device.
See [MFA configuration, acceptance and lost devices](AUTH.md#mandatory-authenticator-verification).

```sql
INSERT INTO kod.profiles (id, full_name, role)
SELECT id, 'REPLACE WITH FULL NAME', 'SUPER_ADMIN'
FROM auth.users
WHERE id = 'REPLACE WITH VERIFIED UUID'::uuid
  AND email_confirmed_at IS NOT NULL AND is_anonymous IS FALSE
RETURNING id, role, is_active;
```

Deleting the Auth user cascades to its profile. To suspend access, an
administrator can set is_active to false. Revoke sessions in Auth separately.

### Backend authorization boundary

Use the authentication middleware for profile lookup. It verifies
the token with Supabase Auth, checks the project and binds the verified UUID
with transaction-local set_config. Missing or inactive profiles grant no
access. Treat errors as denial. Check role explicitly before privileged work.
Do not use a caller-supplied ID or assume auth.uid() exists. A later query in
another transaction does not inherit this identity.

The application controls the PostgreSQL setting. Anyone holding the runtime
database password or able to execute arbitrary SQL as runtime could set a
different UUID. Protect the login and use parameterized queries. RLS cannot
authenticate a database client independently. Runtime still has no profile
write permissions. Preserve FORCE RLS, grants and triggers in future SQL
reviews because Drizzle snapshots do not cover them.

