import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from './client.js';

export type TenantTransaction = Prisma.TransactionClient;

export interface TenantContext {
  tenantId: string;
  userId?: string;
}

/**
 * Runs `fn` inside a single database transaction with `app.tenant_id` set, so
 * every tenant-scoped query is constrained by the RLS policies. The database
 * rejects cross-tenant reads/writes even if application filters are wrong.
 *
 * Always use this for tenant-scoped work. Pass the same transaction client to
 * every query that must be consistent (e.g. read-then-write flows).
 */
export async function withTenant<T>(
  tenantId: string,
  fn: (tx: TenantTransaction, ctx: TenantContext) => Promise<T>,
  options: { userId?: string; isolationLevel?: Prisma.TransactionIsolationLevel } = {},
): Promise<T> {
  const ctx: TenantContext = { tenantId, userId: options.userId };
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      return fn(tx, ctx);
    },
    { isolationLevel: options.isolationLevel },
  );
}

/**
 * Platform-level helper for the super-admin plane (no tenant context). Bypasses
 * RLS because the runtime `app` role has no policy that applies without
 * app.tenant_id; platform operations must use the admin connection instead. This
 * helper is intentionally minimal and should be used sparingly.
 */
export function platformClient(client: PrismaClient): PrismaClient {
  return client;
}