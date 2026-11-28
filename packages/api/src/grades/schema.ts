import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const createGradeSchema = rejectUnknownKeys({
  enrollmentId: z.string().uuid('Invalid enrollment ID.'),
  assessment: z.string().min(1, 'Assessment name is required.').max(100),
  score: z.coerce.number().min(0, 'Score cannot be negative.'),
  maxScore: z.coerce.number().min(1, 'Max score must be positive.'),
});

export type CreateGradeInput = z.infer<typeof createGradeSchema>;

export const updateGradeSchema = rejectUnknownKeys({
  gradeId: z.string().uuid(),
  assessment: z.string().min(1).max(100).optional(),
  score: z.coerce.number().min(0).optional(),
  maxScore: z.coerce.number().min(1).optional(),
});

export type UpdateGradeInput = z.infer<typeof updateGradeSchema>;

export const listGradesQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  enrollmentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
});

export type ListGradesQuery = z.infer<typeof listGradesQuery>;
