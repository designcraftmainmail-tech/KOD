-- One-time Step 3 bootstrap. Run the entire file in Supabase SQL Editor as postgres.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = pg_catalog;

DO $check$
BEGIN
  IF current_user <> 'postgres' OR session_user <> 'postgres'
     OR NOT has_column_privilege('auth.users','id','REFERENCES')
     OR NOT has_schema_privilege('auth','USAGE')
     OR NOT has_database_privilege('kod_migrator',current_database(),'CREATE')
     OR EXISTS (SELECT FROM pg_auth_members WHERE roleid='kod_migrator'::regrole
                AND member='postgres'::regrole AND grantor='postgres'::regrole)
     OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('kod_runtime','kod_migrator')
                AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
  THEN RAISE EXCEPTION 'Unexpected role or privileges. Stop and review.'; END IF;
END $check$;

-- Grant only to the operator, never to the application. Remove this grant before commit.
GRANT kod_migrator TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;
SET LOCAL ROLE kod_migrator;
CREATE SCHEMA drizzle;
REVOKE ALL ON SCHEMA drizzle FROM PUBLIC, anon, authenticated, service_role, kod_runtime;
CREATE TABLE drizzle.__drizzle_migrations (
  id serial PRIMARY KEY, hash text NOT NULL, created_at bigint
);

CREATE SCHEMA "kod";

CREATE TYPE "kod"."profile_role" AS ENUM('SUPER_ADMIN');
CREATE TABLE "kod"."profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"role" "kod"."profile_role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_name_required" CHECK ("kod"."profiles"."full_name" ~ '[^[:space:]]')
);

ALTER TABLE "kod"."profiles" ENABLE ROW LEVEL SECURITY;
RESET ROLE;
ALTER TABLE "kod"."profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;
SET LOCAL ROLE kod_migrator;
CREATE POLICY "runtime_own_active_profile" ON "kod"."profiles" AS PERMISSIVE FOR SELECT TO "kod_runtime" USING (is_active AND id = nullif(current_setting('kod.user_id', true), '')::uuid);

-- Drizzle snapshots do not model FORCE RLS, ACLs or triggers.
ALTER TABLE kod.profiles FORCE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA kod FROM PUBLIC, anon, authenticated, service_role, kod_runtime;

REVOKE ALL ON TABLE kod.profiles FROM PUBLIC, anon, authenticated, service_role, kod_runtime;

REVOKE ALL ON TYPE kod.profile_role FROM PUBLIC, anon, authenticated, service_role, kod_runtime;

GRANT USAGE ON SCHEMA kod TO kod_runtime, postgres;

GRANT SELECT (id, full_name, role) ON kod.profiles TO kod_runtime;

-- Only the trusted dashboard administrator provisions accounts.
GRANT USAGE ON TYPE kod.profile_role TO postgres;

GRANT SELECT, INSERT (id, full_name, role), UPDATE (full_name, is_active)
  ON kod.profiles TO postgres;

CREATE FUNCTION kod.touch_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $trigger$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END;
$trigger$;

REVOKE ALL ON FUNCTION kod.touch_profile() FROM PUBLIC, anon, authenticated, service_role, kod_runtime;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON kod.profiles
FOR EACH ROW EXECUTE FUNCTION kod.touch_profile();

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('30105a3617ac09afc306a171d1f6ca51e148d3f95cf5e6174c15e82d0d828b8e', 1797612962983);

RESET ROLE;
REVOKE kod_migrator FROM postgres GRANTED BY postgres;
REVOKE CREATE ON DATABASE postgres FROM kod_migrator;

DO $verify$
BEGIN
  IF has_database_privilege('kod_migrator',current_database(),'CREATE')
     OR pg_has_role('postgres','kod_migrator','USAGE')
     OR pg_has_role('postgres','kod_migrator','SET')
     OR has_schema_privilege('kod_migrator','auth','USAGE')
     OR has_column_privilege('kod_migrator','auth.users','id','REFERENCES')
     OR has_any_column_privilege('kod_runtime','kod.profiles','INSERT,UPDATE,REFERENCES')
     OR has_table_privilege('kod_runtime','kod.profiles','DELETE,TRUNCATE,TRIGGER')
     OR NOT EXISTS (SELECT FROM pg_class WHERE oid='kod.profiles'::regclass
                    AND relrowsecurity AND relforcerowsecurity AND relowner='kod_migrator'::regrole)
  THEN RAISE EXCEPTION 'Unexpected access after bootstrap. Rolling back.'; END IF;
END $verify$;
COMMIT;
