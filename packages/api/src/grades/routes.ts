import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createGradeSchema,
  updateGradeSchema,
  listGradesQuery,
} from './schema.js';
import type { CreateGradeInput, UpdateGradeInput } from './schema.js';
import {
  createGradeService,
  listGradesService,
  updateGradeService,
  deleteGradeService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'LECTURER', 'HOD'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(createGradeSchema),
  asyncHandler(async (req, res) => {
    const result = await createGradeService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as CreateGradeInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listGradesQuery.safeParse(req.query);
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
    const data = await listGradesService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:gradeId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateGradeSchema),
  asyncHandler(async (req, res) => {
    const gradeId = req.params.gradeId;
    if (!gradeId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Grade not found.' } });
      return;
    }
    const result = await updateGradeService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { gradeId, ...req.body } as UpdateGradeInput,
    );
    res.json(result);
  }),
);

router.delete(
  '/:gradeId',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const gradeId = req.params.gradeId;
    if (!gradeId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Grade not found.' } });
      return;
    }
    const result = await deleteGradeService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      gradeId,
    );
    res.json(result);
  }),
);

export default router;
