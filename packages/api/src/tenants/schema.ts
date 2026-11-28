import { z } from 'zod';
import { rejectUnknownKeys } from '@sp/shared';

export const createTenantSchema = rejectUnknownKeys({
  name: z.string().min(1, 'Tenant name is required.').max(200),
  slug: z.string().min(1, 'Slug is required.').max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case.'),
  legalName: z.string().max(200).optional(),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
