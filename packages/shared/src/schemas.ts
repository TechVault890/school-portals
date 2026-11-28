import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export function paginate<T>(items: T[], total: number, pagination: Pagination): Paginated<T> {
  return {
    items,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  };
}

export const uuidSchema = z.string().uuid();

export const emailSchema = z.string().trim().toLowerCase().email();

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+?254|0)?7\d{8}$/, 'Enter a valid Kenyan phone number.');

export function rejectUnknownKeys<T extends z.ZodRawShape>(shape: T) {
  return z.object(shape).strict();
}