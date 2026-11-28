import { adminPrisma } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { CreateTenantInput } from './schema.js';

export async function createTenantService(context: { userId: string }, input: CreateTenantInput) {
  const existing = await adminPrisma.tenant.findUnique({ where: { slug: input.slug } });
  if (existing) throw AppError.conflict('A tenant with this slug already exists.');

  return adminPrisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        slug: input.slug,
        name: input.name,
        legalName: input.legalName ?? null,
        status: 'active',
      },
    });

    await logAudit(tx, {
      tenantId: tenant.id,
      actorId: context.userId,
      action: 'TENANT_CREATED',
      severity: 'INFO',
      targetType: 'tenant',
      targetId: tenant.id,
    });

    return { id: tenant.id, slug: tenant.slug, name: tenant.name, status: tenant.status };
  });
}

export async function getCurrentTenantService(context: { tenantId: string }) {
  const tenant = await adminPrisma.tenant.findUnique({ where: { id: context.tenantId } });
  if (!tenant) throw AppError.notFound('Tenant not found.');
  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    legalName: tenant.legalName,
    status: tenant.status,
    locale: tenant.locale,
    timezone: tenant.timezone,
  };
}
