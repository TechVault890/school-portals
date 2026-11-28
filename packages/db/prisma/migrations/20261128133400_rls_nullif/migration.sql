-- Harden tenant predicate: treat unset/empty app.tenant_id as NULL (deny all),
-- avoiding '' ::uuid cast errors. Replaces the tenant_isolation policy on every
-- tenant-scoped table. Source of truth: prisma/rls/policies.sql.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'memberships','sessions','refresh_tokens','mfa_factors','consent_records',
    'subscriptions','feature_flags','usage_records','audit_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I
         USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid)
         WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid)',
      t
    );
  END LOOP;
END
$$;