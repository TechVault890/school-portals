import type { Role, MembershipStatus } from '@prisma/client';
import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { hashPassword } from '../lib/password.js';
import { AppError } from '@sp/shared';
import type { InviteMemberInput, UpdateMembershipInput, ListMembershipsQuery } from './schema.js';

export async function inviteMemberService(
  context: { tenantId: string; userId: string; role: string },
  input: InviteMemberInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const existingMembership = await tx.membership.findFirst({
      where: {
        tenantId: context.tenantId,
        user: { email: input.email },
      },
    });
    if (existingMembership) {
      throw AppError.conflict('User is already a member of this tenant.');
    }

    let user = await tx.user.findUnique({ where: { email: input.email } });
    if (!user) {
      const placeholderHash = await hashPassword(Math.random().toString(36));
      user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash: placeholderHash,
          status: 'PENDING',
        },
      });
    }

    const membership = await tx.membership.create({
      data: {
        tenantId: context.tenantId,
        userId: user.id,
        role: input.role.toUpperCase() as Role,
        status: 'INVITED',
      },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'MEMBERSHIP_INVITED',
      severity: 'NOTICE',
      targetType: 'membership',
      targetId: membership.id,
      metadata: { email: input.email, role: input.role },
    });

    return {
      id: membership.id,
      email: user.email,
      role: membership.role,
      status: membership.status,
    };
  });
}

export async function listMembershipsService(
  context: { tenantId: string },
  query: ListMembershipsQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const [memberships, total] = await Promise.all([
      tx.membership.findMany({
        where: { tenantId: context.tenantId },
        include: { user: { select: { id: true, email: true, status: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.membership.count({ where: { tenantId: context.tenantId } }),
    ]);

    return {
      items: memberships.map((m) => ({
        id: m.id,
        userId: m.userId,
        email: m.user.email,
        role: m.role,
        status: m.status,
        title: m.title,
        createdAt: m.createdAt,
        userStatus: m.user.status,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateMembershipService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateMembershipInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const membership = await tx.membership.findUnique({
      where: { id: input.membershipId },
    });
    if (!membership || membership.tenantId !== context.tenantId) {
      throw AppError.notFound('Membership not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.role !== undefined) {
      updateData.role = input.role.toUpperCase() as Role;
    }
    if (input.status !== undefined) {
      updateData.status = input.status as MembershipStatus;
    }

    const updated = await tx.membership.update({
      where: { id: input.membershipId },
      data: updateData,
      include: { user: { select: { id: true, email: true } } },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'MEMBERSHIP_UPDATED',
      severity: 'NOTICE',
      targetType: 'membership',
      targetId: updated.id,
      metadata: {
        targetUserId: updated.userId,
        targetUserEmail: updated.user.email,
        changes: updateData,
      },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      email: updated.user.email,
      role: updated.role,
      status: updated.status,
    };
  });
}

export async function revokeMembershipService(
  context: { tenantId: string; userId: string; role: string },
  membershipId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const membership = await tx.membership.findUnique({
      where: { id: membershipId },
    });
    if (!membership || membership.tenantId !== context.tenantId) {
      throw AppError.notFound('Membership not found.');
    }

    if (membership.userId === context.userId) {
      throw AppError.forbidden('You cannot revoke your own membership.');
    }

    const updated = await tx.membership.update({
      where: { id: membershipId },
      data: { status: 'REVOKED', revokedAt: new Date() },
      include: { user: { select: { id: true, email: true } } },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'MEMBERSHIP_REVOKED',
      severity: 'WARNING',
      targetType: 'membership',
      targetId: updated.id,
      metadata: { targetUserId: updated.userId, targetUserEmail: updated.user.email },
    });

    return { id: updated.id, status: updated.status };
  });
}
