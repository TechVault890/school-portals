import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { CreateCourseInput, UpdateCourseInput, ListCoursesQuery } from './schema.js';

export async function createCourseService(
  context: { tenantId: string; userId: string; role: string },
  input: CreateCourseInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const existing = await tx.course.findUnique({
      where: { tenantId_code: { tenantId: context.tenantId, code: input.code } },
    });
    if (existing) throw AppError.conflict('A course with this code already exists.');

    const course = await tx.course.create({
      data: {
        tenantId: context.tenantId,
        code: input.code,
        name: input.name,
        credits: input.credits,
        lecturerId: input.lecturerId ?? null,
        status: input.status,
      },
      include: { lecturer: { select: { id: true, user: { select: { email: true } } } } },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'COURSE_CREATED',
      severity: 'INFO',
      targetType: 'course',
      targetId: course.id,
      metadata: { code: input.code, name: input.name },
    });

    return {
      id: course.id,
      code: course.code,
      name: course.name,
      credits: course.credits,
      lecturerId: course.lecturerId,
      status: course.status,
    };
  });
}

export async function listCoursesService(
  context: { tenantId: string },
  query: ListCoursesQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const [courses, total] = await Promise.all([
      tx.course.findMany({
        where: {
          tenantId: context.tenantId,
          ...(query.status ? { status: query.status } : {}),
        },
        include: { lecturer: { select: { id: true, user: { select: { email: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.course.count({
        where: {
          tenantId: context.tenantId,
          ...(query.status ? { status: query.status } : {}),
        },
      }),
    ]);

    return {
      items: courses.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        credits: c.credits,
        lecturerId: c.lecturerId,
        lecturerEmail: c.lecturer?.user.email,
        status: c.status,
        createdAt: c.createdAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateCourseService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateCourseInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const course = await tx.course.findUnique({
      where: { id: input.courseId },
    });
    if (!course || course.tenantId !== context.tenantId) {
      throw AppError.notFound('Course not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.code !== undefined) {
      updateData.code = input.code;
    }
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.credits !== undefined) {
      updateData.credits = input.credits;
    }
    if (input.lecturerId !== undefined) {
      updateData.lecturerId = input.lecturerId;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    const updated = await tx.course.update({
      where: { id: input.courseId },
      data: updateData,
      include: { lecturer: { select: { id: true, user: { select: { email: true } } } } },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'COURSE_UPDATED',
      severity: 'INFO',
      targetType: 'course',
      targetId: updated.id,
      metadata: { changes: updateData },
    });

    return {
      id: updated.id,
      code: updated.code,
      name: updated.name,
      credits: updated.credits,
      lecturerId: updated.lecturerId,
      lecturerEmail: updated.lecturer?.user.email,
      status: updated.status,
    };
  });
}

export async function deleteCourseService(
  context: { tenantId: string; userId: string; role: string },
  courseId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const course = await tx.course.findUnique({
      where: { id: courseId },
    });
    if (!course || course.tenantId !== context.tenantId) {
      throw AppError.notFound('Course not found.');
    }

    const enrollmentCount = await tx.enrollment.count({
      where: { courseId, tenantId: context.tenantId },
    });
    if (enrollmentCount > 0) {
      throw AppError.conflict('Cannot delete a course that has enrollments.');
    }

    await tx.course.delete({ where: { id: courseId } });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'COURSE_DELETED',
      severity: 'WARNING',
      targetType: 'course',
      targetId: courseId,
    });

    return { id: courseId };
  });
}
