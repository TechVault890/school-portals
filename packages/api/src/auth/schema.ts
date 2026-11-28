import { z } from 'zod';
import { emailSchema } from '@sp/shared';

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
  tenantSlug: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});
