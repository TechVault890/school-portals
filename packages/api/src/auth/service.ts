import { adminPrisma, appPrisma, withAppTenant } from '../lib/prisma.js';
import { hashPassword, verifyPassword, sha256Hex } from '../lib/password.js';
import { signAccessToken, verifyRefreshToken } from '../lib/jwt.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import { randomUUID } from 'crypto';

const refreshTtlMs = Number(process.env.REFRESH_TOKEN_TTL ?? 1209600) * 1000;

export async function registerService(params: {
  email: string;
  password: string;
}) {
  const existing = await adminPrisma.user.findUnique({ where: { email: params.email } });
  if (existing) throw AppError.conflict('Email already registered.');

  const passwordHash = await hashPassword(params.password);
  const user = await adminPrisma.user.create({
    data: {
      email: params.email,
      passwordHash,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  return { id: user.id, email: user.email, status: user.status };
}

export async function loginService(params: {
  email: string;
  password: string;
  tenantSlug: string;
  ip?: string | null;
  userAgent?: string | null;
}) {
  const tenant = await adminPrisma.tenant.findUnique({ where: { slug: params.tenantSlug } });
  if (!tenant) throw AppError.notFound('Tenant not found.');

  return withAppTenant(tenant.id, async (tx) => {
    const user = await tx.user.findUnique({ where: { email: params.email } });
    if (!user || user.status !== 'ACTIVE') throw AppError.unauthenticated('Invalid credentials.');

    const memberships = await tx.membership.findMany({
      where: { tenantId: tenant.id, userId: user.id, status: 'ACTIVE' },
    });
    const membership = memberships[0];
    if (!membership) throw AppError.forbidden('You are not a member of this tenant.');

    const role = String(membership.role).toLowerCase();

    const valid = await verifyPassword(params.password, user.passwordHash);
    if (!valid) throw AppError.unauthenticated('Invalid credentials.');

    const expiresAt = new Date(Date.now() + refreshTtlMs);
    const session = await tx.session.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        ip: params.ip ?? null,
        userAgent: params.userAgent ?? null,
        status: 'ACTIVE',
        expiresAt,
      },
    });

    const familyId = randomUUID();
    const refreshTokenRaw = randomUUID();
    const tokenHash = sha256Hex(refreshTokenRaw);

    await tx.refreshToken.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        sessionId: session.id,
        tokenHash,
        familyId,
        expiresAt,
      },
    });

    await logAudit(tx, {
      tenantId: tenant.id,
      actorId: user.id,
      action: 'USER_LOGIN',
      severity: 'INFO',
      ip: params.ip ?? null,
      userAgent: params.userAgent ?? null,
    });

    const tokenPayload = {
      userId: user.id,
      tenantId: tenant.id,
      role,
      sessionId: session.id,
    };

    return {
      user: { id: user.id, email: user.email, role },
      accessToken: signAccessToken(tokenPayload),
      refreshToken: refreshTokenRaw,
    };
  });
}

export async function refreshService(params: {
  refreshToken: string;
  ip?: string | null;
  userAgent?: string | null;
}) {
  const payload = verifyRefreshToken(params.refreshToken);

  return withAppTenant(payload.tenantId, async (tx) => {
    const tokenHash = sha256Hex(params.refreshToken);
    const existing = await tx.refreshToken.findUnique({ where: { tokenHash } });
    if (!existing) throw AppError.unauthenticated('Invalid or expired token.');
    if (existing.expiresAt < new Date()) throw AppError.unauthenticated('Invalid or expired token.');
    if (existing.sessionId !== payload.sessionId) {
      throw AppError.unauthenticated('Invalid or expired token.');
    }
    if (existing.replacedById) {
      throw AppError.forbidden('Token reuse detected. Session revoked.');
    }

    const newRefreshRaw = randomUUID();
    const newTokenHash = sha256Hex(newRefreshRaw);
    const expiresAt = new Date(Date.now() + refreshTtlMs);

    const newToken = await tx.refreshToken.create({
      data: {
        tenantId: payload.tenantId,
        userId: payload.userId,
        sessionId: payload.sessionId,
        tokenHash: newTokenHash,
        familyId: existing.familyId,
        expiresAt,
      },
    });

    await tx.refreshToken.update({
      where: { id: existing.id },
      data: { replacedById: newToken.id, reusedAt: new Date() },
    });

    await logAudit(tx, {
      tenantId: payload.tenantId,
      actorId: payload.userId,
      action: 'TOKEN_REFRESHED',
      severity: 'INFO',
      ip: params.ip ?? null,
      userAgent: params.userAgent ?? null,
    });

    const tokenPayload = {
      userId: payload.userId,
      tenantId: payload.tenantId,
      role: payload.role,
      sessionId: payload.sessionId,
    };

    return {
      accessToken: signAccessToken(tokenPayload),
      refreshToken: newRefreshRaw,
    };
  });
}

export async function logoutService(params: {
  refreshToken: string;
}) {
  const payload = verifyRefreshToken(params.refreshToken);

  return withAppTenant(payload.tenantId, async (tx) => {
    const tokenHash = sha256Hex(params.refreshToken);
    await tx.refreshToken.deleteMany({ where: { tokenHash } });

    await tx.session.update({
      where: { id: payload.sessionId },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    await logAudit(tx, {
      tenantId: payload.tenantId,
      actorId: payload.userId,
      action: 'USER_LOGOUT',
      severity: 'INFO',
    });

    return { ok: true };
  });
}

export async function meService(context: {
  userId: string;
  tenantId: string;
  role: string;
}) {
  const user = await appPrisma.user.findUnique({ where: { id: context.userId } });
  if (!user) throw AppError.notFound('User not found.');

  return {
    user: { id: user.id, email: user.email, role: context.role },
    tenantId: context.tenantId,
  };
}
