import { z } from 'zod';
import { emailSchema, paginationSchema, rejectUnknownKeys, uuidSchema } from '@sp/shared';
import { ROLES } from '@sp/shared';

export const inviteMemberSchema = rejectUnknownKeys({
  email: emailSchema,
  role: z.enum([
    ROLES.STUDENT,
    ROLES.LECTURER,
    ROLES.HOD,
    ROLES.REGISTRAR,
    ROLES.ADMISSIONS,
    ROLES.FINANCE,
    ROLES.WELFARE,
    ROLES.LIBRARIAN,
    ROLES.COLLEGE_ADMIN,
    ROLES.PARENT,
  ]),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export const updateMembershipSchema = rejectUnknownKeys({
  membershipId: uuidSchema,
  role: z
    .enum([
      ROLES.STUDENT,
      ROLES.LECTURER,
      ROLES.HOD,
      ROLES.REGISTRAR,
      ROLES.ADMISSIONS,
      ROLES.FINANCE,
      ROLES.WELFARE,
      ROLES.LIBRARIAN,
      ROLES.COLLEGE_ADMIN,
      ROLES.PARENT,
    ])
    .optional(),
  status: z
    .enum(['INVITED', 'ACTIVE', 'SUSPENDED', 'REVOKED'])
    .optional(),
});

export type UpdateMembershipInput = z.infer<typeof updateMembershipSchema>;

export const listMembershipsQuery = paginationSchema;

export type ListMembershipsQuery = z.infer<typeof listMembershipsQuery>;
