import { z } from 'zod';
import { emailSchema, rejectUnknownKeys } from '@sp/shared';

export const createStudentSchema = rejectUnknownKeys({
  email: emailSchema,
  admissionNo: z.string().min(1, 'Admission number is required.').max(50),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = rejectUnknownKeys({
  studentId: z.string().uuid(),
  admissionNo: z.string().min(1).max(50).optional(),
  status: z.enum(['active', 'suspended', 'graduated', 'withdrawn']).optional(),
});

export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

export const listStudentsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'suspended', 'graduated', 'withdrawn']).optional(),
});

export type ListStudentsQuery = z.infer<typeof listStudentsQuery>;
