export { prisma } from './client.js';
export { withTenant, platformClient } from './tenant.js';
export type { TenantContext, TenantTransaction } from './tenant.js';
export * from '@prisma/client';