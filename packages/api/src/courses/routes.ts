import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createCourseSchema,
  updateCourseSchema,
  listCoursesQuery,
} from './schema.js';
import type { CreateCourseInput, UpdateCourseInput } from './schema.js';
import {
  createCourseService,
  listCoursesService,
  updateCourseService,
  deleteCourseService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'LECTURER', 'HOD'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(createCourseSchema),
  asyncHandler(async (req, res) => {
    const result = await createCourseService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as CreateCourseInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listCoursesQuery.safeParse(req.query);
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
    const data = await listCoursesService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:courseId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateCourseSchema),
  asyncHandler(async (req, res) => {
    const courseId = req.params.courseId;
    if (!courseId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Course not found.' } });
      return;
    }
    const result = await updateCourseService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { courseId, ...req.body } as UpdateCourseInput,
    );
    res.json(result);
  }),
);

router.delete(
  '/:courseId',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const courseId = req.params.courseId;
    if (!courseId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Course not found.' } });
      return;
    }
    const result = await deleteCourseService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      courseId,
    );
    res.json(result);
  }),
);

export default router;
