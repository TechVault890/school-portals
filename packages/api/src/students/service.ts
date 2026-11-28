import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { CreateStudentInput, UpdateStudentInput, ListStudentsQuery } from './schema.js';

export async function createStudentService(
  context: { tenantId: string; userId: string; role: string },
  input: CreateStudentInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const existing = await tx.student.findUnique({
      where: { tenantId_admissionNo: { tenantId: context.tenantId, admissionNo: input.admissionNo } },
    });
    if (existing) throw AppError.conflict('A student with this admission number already exists.');

    let user = await tx.user.findUnique({ where: { email: input.email } });
    if (!user) {
      user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash: '',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      });
    }

    const existingMembership = await tx.membership.findFirst({
      where: { tenantId: context.tenantId, userId: user.id, role: 'STUDENT' },
    });
    if (existingMembership) {
      throw AppError.conflict('User is already a student member of this tenant.');
    }

    const membership = await tx.membership.create({
      data: {
        tenantId: context.tenantId,
        userId: user.id,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    });

    const student = await tx.student.create({
      data: {
        tenantId: context.tenantId,
        userId: user.id,
        admissionNo: input.admissionNo,
        status: 'active',
      },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'STUDENT_CREATED',
      severity: 'INFO',
      targetType: 'student',
      targetId: student.id,
      metadata: { email: input.email, admissionNo: input.admissionNo },
    });

    return {
      id: student.id,
      userId: student.userId,
      email: user.email,
      admissionNo: student.admissionNo,
      status: student.status,
      membershipId: membership.id,
    };
  });
}

export async function listStudentsService(
  context: { tenantId: string },
  query: ListStudentsQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const [students, total] = await Promise.all([
      tx.student.findMany({
        where: {
          tenantId: context.tenantId,
          ...(query.status ? { status: query.status } : {}),
        },
        include: { user: { select: { id: true, email: true, status: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.student.count({
        where: {
          tenantId: context.tenantId,
          ...(query.status ? { status: query.status } : {}),
        },
      }),
    ]);

    return {
      items: students.map((s) => ({
        id: s.id,
        userId: s.userId,
        email: s.user.email,
        admissionNo: s.admissionNo,
        status: s.status,
        userStatus: s.user.status,
        createdAt: s.createdAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateStudentService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateStudentInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const student = await tx.student.findUnique({
      where: { id: input.studentId },
    });
    if (!student || student.tenantId !== context.tenantId) {
      throw AppError.notFound('Student not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.admissionNo !== undefined) {
      updateData.admissionNo = input.admissionNo;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    const updated = await tx.student.update({
      where: { id: input.studentId },
      data: updateData,
      include: { user: { select: { id: true, email: true } } },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'STUDENT_UPDATED',
      severity: 'INFO',
      targetType: 'student',
      targetId: updated.id,
      metadata: { targetUserId: updated.userId, changes: updateData },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      email: updated.user.email,
      admissionNo: updated.admissionNo,
      status: updated.status,
    };
  });
}

export async function deleteStudentService(
  context: { tenantId: string; userId: string; role: string },
  studentId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const student = await tx.student.findUnique({
      where: { id: studentId },
    });
    if (!student || student.tenantId !== context.tenantId) {
      throw AppError.notFound('Student not found.');
    }

    const enrollmentCount = await tx.enrollment.count({
      where: { studentId, tenantId: context.tenantId },
    });
    if (enrollmentCount > 0) {
      throw AppError.conflict('Cannot delete a student that has enrollments.');
    }

    await tx.student.delete({ where: { id: studentId } });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'STUDENT_DELETED',
      severity: 'WARNING',
      targetType: 'student',
      targetId: studentId,
    });

    return { id: studentId };
  });
}
