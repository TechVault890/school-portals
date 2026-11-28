import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const createEnrollmentSchema = rejectUnknownKeys({
  studentId: z.string().uuid('Invalid student ID.'),
  courseId: z.string().uuid('Invalid course ID.'),
});

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;

export const updateEnrollmentSchema = rejectUnknownKeys({
  enrollmentId: z.string().uuid(),
  status: z.enum(['active', 'completed', 'dropped', 'withdrawn']).optional(),
});

export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;

export const listEnrollmentsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  courseId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  status: z.enum(['active', 'completed', 'dropped', 'withdrawn']).optional(),
});

export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuery>;
