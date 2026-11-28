import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const createInvoiceSchema = rejectUnknownKeys({
  studentId: z.string().uuid('Invalid student ID.'),
  description: z.string().min(1, 'Description is required.').max(500),
  amount: z.coerce.number().min(0, 'Amount cannot be negative.'),
  dueDate: z.string().datetime('Invalid due date.'),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const updateInvoiceSchema = rejectUnknownKeys({
  invoiceId: z.string().uuid(),
  description: z.string().min(1).max(500).optional(),
  amount: z.coerce.number().min(0).optional(),
  status: z.enum(['unpaid', 'partially_paid', 'paid', 'voided', 'overdue']).optional(),
  dueDate: z.string().datetime().optional(),
});

export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;

export const listInvoicesQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  studentId: z.string().uuid().optional(),
  status: z.enum(['unpaid', 'partially_paid', 'paid', 'voided', 'overdue']).optional(),
});

export type ListInvoicesQuery = z.infer<typeof listInvoicesQuery>;
