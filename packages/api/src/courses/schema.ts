import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const createCourseSchema = rejectUnknownKeys({
  code: z.string().min(1, 'Course code is required.').max(20).toUpperCase(),
  name: z.string().min(1, 'Course name is required.').max(200),
  credits: z.coerce.number().int().min(1).max(10).default(3),
  lecturerId: z.string().uuid().optional(),
  status: z.enum(['active', 'archived']).default('active'),
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = rejectUnknownKeys({
  courseId: z.string().uuid(),
  code: z.string().min(1).max(20).toUpperCase().optional(),
  name: z.string().min(1).max(200).optional(),
  credits: z.coerce.number().int().min(1).max(10).optional(),
  lecturerId: z.string().uuid().optional().nullable(),
  status: z.enum(['active', 'archived']).optional(),
});

export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;

export const listCoursesQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'archived']).optional(),
});

export type ListCoursesQuery = z.infer<typeof listCoursesQuery>;
