import { PrismaClient, type Prisma } from '@prisma/client';
import { prisma as adminPrisma } from '@sp/db';

const globalForAppPrisma = globalThis as unknown as { appPrisma?: PrismaClient };

export const appPrisma =
  globalForAppPrisma.appPrisma ??
  new PrismaClient({
    datasourceUrl: process.env.DATABASE_APP_URL,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForAppPrisma.appPrisma = appPrisma;
}

export { adminPrisma };

/**
 * Runs `fn` inside a transaction on the low-privilege `app` role connection,
 * with `app.tenant_id` set so RLS constrains every tenant-scoped query.
 */
export async function withAppTenant<T>(
  tenantId: string,
  fn: (tx: Prisma.TransactionClient, ctx: { tenantId: string; userId?: string }) => Promise<T>,
  options: { userId?: string } = {},
): Promise<T> {
  const ctx = { tenantId, userId: options.userId };
  return appPrisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
    return fn(tx, ctx);
  });
}
