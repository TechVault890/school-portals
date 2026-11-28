import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type {
  CreateEnrollmentInput,
  UpdateEnrollmentInput,
  ListEnrollmentsQuery,
} from './schema.js';

export async function createEnrollmentService(
  context: { tenantId: string; userId: string; role: string },
  input: CreateEnrollmentInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const student = await tx.student.findUnique({
      where: { id: input.studentId },
    });
    if (!student || student.tenantId !== context.tenantId) {
      throw AppError.notFound('Student not found.');
    }

    const course = await tx.course.findUnique({
      where: { id: input.courseId },
    });
    if (!course || course.tenantId !== context.tenantId) {
      throw AppError.notFound('Course not found.');
    }

    const existing = await tx.enrollment.findUnique({
      where: { tenantId_studentId_courseId: { tenantId: context.tenantId, studentId: input.studentId, courseId: input.courseId } },
    });
    if (existing) throw AppError.conflict('Student is already enrolled in this course.');

    const enrollment = await tx.enrollment.create({
      data: {
        tenantId: context.tenantId,
        studentId: input.studentId,
        courseId: input.courseId,
        status: 'active',
      },
      include: {
        student: { select: { admissionNo: true, user: { select: { email: true } } } },
        course: { select: { code: true, name: true } },
      },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'ENROLLMENT_CREATED',
      severity: 'INFO',
      targetType: 'enrollment',
      targetId: enrollment.id,
      metadata: { studentId: input.studentId, courseId: input.courseId },
    });

    return {
      id: enrollment.id,
      studentId: enrollment.studentId,
      studentEmail: enrollment.student.user.email,
      studentAdmissionNo: enrollment.student.admissionNo,
      courseId: enrollment.courseId,
      courseCode: enrollment.course.code,
      courseName: enrollment.course.name,
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt,
    };
  });
}

export async function listEnrollmentsService(
  context: { tenantId: string },
  query: ListEnrollmentsQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = { tenantId: context.tenantId };
    if (query.courseId) where.courseId = query.courseId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status;

    const [enrollments, total] = await Promise.all([
      tx.enrollment.findMany({
        where,
        include: {
          student: { select: { admissionNo: true, user: { select: { email: true } } } },
          course: { select: { code: true, name: true } },
        },
        orderBy: { enrolledAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.enrollment.count({ where }),
    ]);

    return {
      items: enrollments.map((e) => ({
        id: e.id,
        studentId: e.studentId,
        studentEmail: e.student.user.email,
        studentAdmissionNo: e.student.admissionNo,
        courseId: e.courseId,
        courseCode: e.course.code,
        courseName: e.course.name,
        status: e.status,
        enrolledAt: e.enrolledAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateEnrollmentService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateEnrollmentInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const enrollment = await tx.enrollment.findUnique({
      where: { id: input.enrollmentId },
    });
    if (!enrollment || enrollment.tenantId !== context.tenantId) {
      throw AppError.notFound('Enrollment not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    const updated = await tx.enrollment.update({
      where: { id: input.enrollmentId },
      data: updateData,
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'ENROLLMENT_UPDATED',
      severity: 'INFO',
      targetType: 'enrollment',
      targetId: updated.id,
      metadata: { changes: updateData },
    });

    return {
      id: updated.id,
      studentId: updated.studentId,
      courseId: updated.courseId,
      status: updated.status,
    };
  });
}

export async function deleteEnrollmentService(
  context: { tenantId: string; userId: string; role: string },
  enrollmentId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const enrollment = await tx.enrollment.findUnique({
      where: { id: enrollmentId },
    });
    if (!enrollment || enrollment.tenantId !== context.tenantId) {
      throw AppError.notFound('Enrollment not found.');
    }

    await tx.enrollment.delete({ where: { id: enrollmentId } });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'ENROLLMENT_DELETED',
      severity: 'WARNING',
      targetType: 'enrollment',
      targetId: enrollmentId,
    });

    return { id: enrollmentId };
  });
}
