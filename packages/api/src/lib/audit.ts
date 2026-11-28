import type { Prisma, AuditSeverity } from '@prisma/client';
import { createHash } from 'crypto';

function computeHash(prevHash: string | null, data: {
  action: string;
  severity?: AuditSeverity;
  targetType?: string | null;
  targetId?: string | null;
  actorId?: string | null;
}): string {
  const payload = JSON.stringify({
    prevHash,
    action: data.action,
    severity: data.severity,
    targetType: data.targetType,
    targetId: data.targetId,
    actorId: data.actorId,
    ts: Date.now(),
  });
  return createHash('sha256').update(payload).digest('hex');
}

export async function logAudit(
  tx: Prisma.TransactionClient,
  data: {
    tenantId: string;
    actorId?: string | null;
    action: string;
    severity?: AuditSeverity;
    targetType?: string | null;
    targetId?: string | null;
    ip?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown> | null;
  },
): Promise<void> {
  const latest = await tx.auditLog.findFirst({
    where: { tenantId: data.tenantId },
    orderBy: { createdAt: 'desc' },
  });
  const prevHash = latest?.hash ?? null;
  const hash = computeHash(prevHash, {
    action: data.action,
    severity: data.severity,
    targetType: data.targetType,
    targetId: data.targetId,
    actorId: data.actorId,
  });

  await tx.auditLog.create({
    data: {
      tenantId: data.tenantId,
      actorId: data.actorId ?? null,
      action: data.action,
      severity: data.severity ?? 'INFO',
      targetType: data.targetType ?? null,
      targetId: data.targetId ?? null,
      ip: data.ip ?? null,
      userAgent: data.userAgent ?? null,
      metadata: (data.metadata ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
      prevHash,
      hash,
    },
  });
}
