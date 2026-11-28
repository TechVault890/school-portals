import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  inviteMemberSchema,
  updateMembershipSchema,
  listMembershipsQuery,
} from './schema.js';
import type { InviteMemberInput, UpdateMembershipInput } from './schema.js';
import {
  inviteMemberService,
  listMembershipsService,
  updateMembershipService,
  revokeMembershipService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(inviteMemberSchema),
  asyncHandler(async (req, res) => {
    const result = await inviteMemberService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as InviteMemberInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listMembershipsQuery.safeParse(req.query);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      res.status(422).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please check the highlighted fields.',
          details,
        },
      });
      return;
    }
    const data = await listMembershipsService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:membershipId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateMembershipSchema),
  asyncHandler(async (req, res) => {
    const membershipId = req.params.membershipId;
    if (!membershipId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Membership not found.' } });
      return;
    }
    const result = await updateMembershipService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { membershipId, ...req.body } as UpdateMembershipInput,
    );
    res.json(result);
  }),
);

router.delete(
  '/:membershipId',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const membershipId = req.params.membershipId;
    if (!membershipId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Membership not found.' } });
      return;
    }
    const result = await revokeMembershipService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      membershipId,
    );
    res.json(result);
  }),
);

export default router;
