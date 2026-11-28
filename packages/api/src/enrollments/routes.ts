import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createEnrollmentSchema,
  updateEnrollmentSchema,
  listEnrollmentsQuery,
} from './schema.js';
import type { CreateEnrollmentInput, UpdateEnrollmentInput } from './schema.js';
import {
  createEnrollmentService,
  listEnrollmentsService,
  updateEnrollmentService,
  deleteEnrollmentService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'REGISTRAR', 'ADMISSIONS', 'LECTURER', 'HOD'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(createEnrollmentSchema),
  asyncHandler(async (req, res) => {
    const result = await createEnrollmentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as CreateEnrollmentInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listEnrollmentsQuery.safeParse(req.query);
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
    const data = await listEnrollmentsService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:enrollmentId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateEnrollmentSchema),
  asyncHandler(async (req, res) => {
    const enrollmentId = req.params.enrollmentId;
    if (!enrollmentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Enrollment not found.' } });
      return;
    }
    const result = await updateEnrollmentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { enrollmentId, ...req.body } as UpdateEnrollmentInput,
    );
    res.json(result);
  }),
);

router.delete(
  '/:enrollmentId',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const enrollmentId = req.params.enrollmentId;
    if (!enrollmentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Enrollment not found.' } });
      return;
    }
    const result = await deleteEnrollmentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      enrollmentId,
    );
    res.json(result);
  }),
);

export default router;
