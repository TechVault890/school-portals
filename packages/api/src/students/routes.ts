import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createStudentSchema,
  updateStudentSchema,
  listStudentsQuery,
} from './schema.js';
import type { CreateStudentInput, UpdateStudentInput } from './schema.js';
import {
  createStudentService,
  listStudentsService,
  updateStudentService,
  deleteStudentService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'REGISTRAR', 'ADMISSIONS'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(createStudentSchema),
  asyncHandler(async (req, res) => {
    const result = await createStudentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as CreateStudentInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listStudentsQuery.safeParse(req.query);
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
    const data = await listStudentsService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:studentId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateStudentSchema),
  asyncHandler(async (req, res) => {
    const studentId = req.params.studentId;
    if (!studentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
      return;
    }
    const result = await updateStudentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { studentId, ...req.body } as UpdateStudentInput,
    );
    res.json(result);
  }),
);

router.delete(
  '/:studentId',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const studentId = req.params.studentId;
    if (!studentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
      return;
    }
    const result = await deleteStudentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      studentId,
    );
    res.json(result);
  }),
);

export default router;
