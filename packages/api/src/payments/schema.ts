import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const recordPaymentSchema = rejectUnknownKeys({
  invoiceId: z.string().uuid('Invalid invoice ID.'),
  amount: z.coerce.number().min(0, 'Amount cannot be negative.'),
  method: z.enum(['mpesa', 'cash', 'bank_transfer', 'card']),
  reference: z.string().optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const listPaymentsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  invoiceId: z.string().uuid().optional(),
  method: z.enum(['mpesa', 'cash', 'bank_transfer', 'card']).optional(),
  status: z.enum(['pending', 'completed', 'failed', 'refunded']).optional(),
});

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuery>;
