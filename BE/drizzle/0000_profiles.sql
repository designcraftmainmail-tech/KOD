CREATE SCHEMA "kod";
--> statement-breakpoint
CREATE TYPE "kod"."profile_role" AS ENUM('SUPER_ADMIN');--> statement-breakpoint
CREATE TABLE "kod"."profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"role" "kod"."profile_role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_name_required" CHECK ("kod"."profiles"."full_name" ~ '[^[:space:]]')
);
--> statement-breakpoint
ALTER TABLE "kod"."profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "kod"."profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "runtime_own_active_profile" ON "kod"."profiles" AS PERMISSIVE FOR SELECT TO "kod_runtime" USING (is_active AND id = nullif(current_setting('kod.user_id', true), '')::uuid);
--> statement-breakpoint
-- Drizzle snapshots do not model FORCE RLS, ACLs or triggers.
ALTER TABLE kod.profiles FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON SCHEMA kod FROM PUBLIC, anon, authenticated, service_role, kod_runtime;
--> statement-breakpoint
REVOKE ALL ON TABLE kod.profiles FROM PUBLIC, anon, authenticated, service_role, kod_runtime;
--> statement-breakpoint
REVOKE ALL ON TYPE kod.profile_role FROM PUBLIC, anon, authenticated, service_role, kod_runtime;
--> statement-breakpoint
GRANT USAGE ON SCHEMA kod TO kod_runtime, postgres;
--> statement-breakpoint
GRANT SELECT (id, full_name, role) ON kod.profiles TO kod_runtime;
--> statement-breakpoint
-- Only the trusted dashboard administrator provisions accounts.
GRANT USAGE ON TYPE kod.profile_role TO postgres;
--> statement-breakpoint
GRANT SELECT, INSERT (id, full_name, role), UPDATE (full_name, is_active)
  ON kod.profiles TO postgres;
--> statement-breakpoint
CREATE FUNCTION kod.touch_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION kod.touch_profile() FROM PUBLIC, anon, authenticated, service_role, kod_runtime;
--> statement-breakpoint
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON kod.profiles
FOR EACH ROW EXECUTE FUNCTION kod.touch_profile();
