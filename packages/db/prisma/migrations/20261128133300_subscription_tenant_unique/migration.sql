-- Add unique constraint on subscriptions.tenant_id (one subscription per tenant).
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_tenant_id_key" UNIQUE ("tenant_id");