import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  recordPaymentSchema,
  listPaymentsQuery,
} from './schema.js';
import type { RecordPaymentInput } from './schema.js';
import {
  recordPaymentService,
  listPaymentsService,
  completePaymentService,
  failPaymentService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'FINANCE', 'REGISTRAR', 'ADMISSIONS'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(recordPaymentSchema),
  asyncHandler(async (req, res) => {
    const result = await recordPaymentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as RecordPaymentInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listPaymentsQuery.safeParse(req.query);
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
    const data = await listPaymentsService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.post(
  '/:paymentId/complete',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const paymentId = req.params.paymentId;
    if (!paymentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payment not found.' } });
      return;
    }
    const result = await completePaymentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      paymentId,
    );
    res.json(result);
  }),
);

router.post(
  '/:paymentId/fail',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const paymentId = req.params.paymentId;
    if (!paymentId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payment not found.' } });
      return;
    }
    const result = await failPaymentService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      paymentId,
    );
    res.json(result);
  }),
);

export default router;
