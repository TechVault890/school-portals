import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { CreateGradeInput, UpdateGradeInput, ListGradesQuery } from './schema.js';

export async function createGradeService(
  context: { tenantId: string; userId: string; role: string },
  input: CreateGradeInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const enrollment = await tx.enrollment.findUnique({
      where: { id: input.enrollmentId },
      include: { course: true, student: true },
    });
    if (!enrollment || enrollment.tenantId !== context.tenantId) {
      throw AppError.notFound('Enrollment not found.');
    }

    if (input.score > input.maxScore) {
      throw AppError.conflict('Score cannot exceed max score.');
    }

    const existing = await tx.grade.findFirst({
      where: {
        tenantId: context.tenantId,
        enrollmentId: input.enrollmentId,
        assessment: input.assessment,
      },
    });
    if (existing) throw AppError.conflict('A grade with this assessment already exists for this enrollment.');

    // Store scores as integer hundredths (e.g. 85.50 -> 8550)
    const scoreCents = Math.round(input.score * 100);
    const maxScoreCents = Math.round(input.maxScore * 100);

    const grade = await tx.grade.create({
      data: {
        tenantId: context.tenantId,
        enrollmentId: input.enrollmentId,
        assessment: input.assessment,
        scoreCents: BigInt(scoreCents),
        maxScoreCents: BigInt(maxScoreCents),
      },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'GRADE_CREATED',
      severity: 'INFO',
      targetType: 'grade',
      targetId: grade.id,
      metadata: { enrollmentId: input.enrollmentId, assessment: input.assessment, score: input.score },
    });

    return {
      id: grade.id,
      enrollmentId: grade.enrollmentId,
      assessment: grade.assessment,
      score: Number(grade.scoreCents) / 100,
      maxScore: Number(grade.maxScoreCents) / 100,
      recordedAt: grade.recordedAt,
    };
  });
}

export async function listGradesService(
  context: { tenantId: string },
  query: ListGradesQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = { tenantId: context.tenantId };
    if (query.enrollmentId) where.enrollmentId = query.enrollmentId;
    if (query.courseId) {
      where.enrollment = { courseId: query.courseId };
    }

    const [grades, total] = await Promise.all([
      tx.grade.findMany({
        where,
        include: {
          enrollment: {
            include: {
              student: { select: { admissionNo: true, user: { select: { email: true } } } },
              course: { select: { code: true, name: true } },
            },
          },
        },
        orderBy: { recordedAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.grade.count({ where }),
    ]);

    return {
      items: grades.map((g) => ({
        id: g.id,
        enrollmentId: g.enrollmentId,
        studentEmail: g.enrollment.student.user.email,
        studentAdmissionNo: g.enrollment.student.admissionNo,
        courseCode: g.enrollment.course.code,
        courseName: g.enrollment.course.name,
        assessment: g.assessment,
        score: Number(g.scoreCents) / 100,
        maxScore: Number(g.maxScoreCents) / 100,
        percentage: g.maxScoreCents > 0 ? (Number(g.scoreCents) / Number(g.maxScoreCents)) * 100 : 0,
        recordedAt: g.recordedAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateGradeService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateGradeInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const grade = await tx.grade.findUnique({
      where: { id: input.gradeId },
    });
    if (!grade || grade.tenantId !== context.tenantId) {
      throw AppError.notFound('Grade not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.assessment !== undefined) {
      updateData.assessment = input.assessment;
    }
    if (input.score !== undefined) {
      updateData.scoreCents = BigInt(Math.round(input.score * 100));
    }
    if (input.maxScore !== undefined) {
      updateData.maxScoreCents = BigInt(Math.round(input.maxScore * 100));
    }

    const updated = await tx.grade.update({
      where: { id: input.gradeId },
      data: updateData,
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'GRADE_UPDATED',
      severity: 'INFO',
      targetType: 'grade',
      targetId: updated.id,
      metadata: { changes: updateData },
    });

    return {
      id: updated.id,
      enrollmentId: updated.enrollmentId,
      assessment: updated.assessment,
      score: Number(updated.scoreCents) / 100,
      maxScore: Number(updated.maxScoreCents) / 100,
    };
  });
}

export async function deleteGradeService(
  context: { tenantId: string; userId: string; role: string },
  gradeId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const grade = await tx.grade.findUnique({
      where: { id: gradeId },
    });
    if (!grade || grade.tenantId !== context.tenantId) {
      throw AppError.notFound('Grade not found.');
    }

    await tx.grade.delete({ where: { id: gradeId } });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'GRADE_DELETED',
      severity: 'WARNING',
      targetType: 'grade',
      targetId: gradeId,
    });

    return { id: gradeId };
  });
}
