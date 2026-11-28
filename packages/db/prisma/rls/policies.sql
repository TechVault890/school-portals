-- School Portals — Row-Level Security policies.
--
-- This file is the source of truth for tenant isolation at the database level.
-- The generated migration prisma/migrations/<ts>_rls/migration.sql inlines these
-- statements (Prisma's migration runner does not expand psql meta-commands), so
-- keep the two in sync when editing.
--
-- Model:
--   * Migrations and seeding run as the table owner / admin role, which bypasses
--     RLS. The runtime connects as the unprivileged `app` role, which is subject
--     to every policy below.
--   * The current tenant is communicated per transaction via
--         SELECT set_config('app.tenant_id', '<uuid>', true);
--     (equivalently SET LOCAL app.tenant_id = '<uuid>').
--   * When app.tenant_id is unset, current_setting(...) returns NULL, every
--     predicate evaluates to NULL/false, and no rows are visible — deny by
--     default.

-- ─────────────────────────── Runtime role ───────────────────────────
-- Local development uses password 'app' (see .env DATABASE_APP_URL).
-- In production, provision LOGIN + a secret-manager password out-of-band and
-- ALTER ROLE app PASSWORD ...; never commit real credentials.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app') THEN
    CREATE ROLE app LOGIN PASSWORD 'app' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app;

-- ─────────────────────────── Helper predicate ───────────────────────────
-- tenant_id = current tenant, or no rows when app.tenant_id is unset.
-- (Inlined per-policy below because policy expressions cannot reference a
--  parameterised function without it being part of the migration surface.)

-- ─────────────────────────── Tenant-scoped tables ───────────────────────────

CREATE POLICY tenant_isolation ON "memberships"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "sessions"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "refresh_tokens"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "mfa_factors"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "consent_records"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "subscriptions"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "feature_flags"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "usage_records"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "courses"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "students"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "enrollments"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "grades"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "invoices"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "payments"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON "mpesa_transactions"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

-- Audit log: append-only. The app role may INSERT and SELECT within its tenant,
-- but never UPDATE or DELETE (no grants + immutability trigger below).
CREATE POLICY tenant_isolation ON "audit_logs"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

REVOKE UPDATE, DELETE ON "audit_logs" FROM app;

-- ─────────────────────────── Enable RLS ───────────────────────────
-- FORCE is intentionally NOT used: the owner/admin (migrations, seed) must be
-- able to operate across tenants. The unprivileged `app` role is always subject
-- to the policies regardless.

ALTER TABLE "memberships"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refresh_tokens"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mfa_factors"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consent_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscriptions"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "feature_flags"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "usage_records"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "courses"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "students"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "enrollments"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "grades"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invoices"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payments"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mpesa_transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs"      ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────── Audit immutability ───────────────────────────
-- Reject any UPDATE or DELETE on audit_logs for every role. Tamper-evidence is
-- further provided by the hash chain (prev_hash/hash) computed in the app.
CREATE OR REPLACE FUNCTION audit_logs_immutable()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_logs_no_update ON "audit_logs";
CREATE TRIGGER audit_logs_no_update
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION audit_logs_immutable();