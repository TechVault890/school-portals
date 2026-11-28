import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createInvoiceSchema,
  updateInvoiceSchema,
  listInvoicesQuery,
} from './schema.js';
import type { CreateInvoiceInput, UpdateInvoiceInput } from './schema.js';
import {
  createInvoiceService,
  listInvoicesService,
  updateInvoiceService,
  voidInvoiceService,
} from './service.js';

const router: Router = Router();

const WRITE_ROLES = ['COLLEGE_ADMIN', 'PLATFORM_SUPER_ADMIN', 'FINANCE', 'REGISTRAR', 'ADMISSIONS'] as const;

router.post(
  '',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(createInvoiceSchema),
  asyncHandler(async (req, res) => {
    const result = await createInvoiceService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      req.body as CreateInvoiceInput,
    );
    res.status(201).json(result);
  }),
);

router.get(
  '',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = listInvoicesQuery.safeParse(req.query);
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
    const data = await listInvoicesService(
      { tenantId: req.context!.tenantId },
      result.data,
    );
    res.json(data);
  }),
);

router.patch(
  '/:invoiceId',
  authenticate,
  authorize(...WRITE_ROLES),
  validate(updateInvoiceSchema),
  asyncHandler(async (req, res) => {
    const invoiceId = req.params.invoiceId;
    if (!invoiceId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Invoice not found.' } });
      return;
    }
    const result = await updateInvoiceService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      { invoiceId, ...req.body } as UpdateInvoiceInput,
    );
    res.json(result);
  }),
);

router.post(
  '/:invoiceId/void',
  authenticate,
  authorize(...WRITE_ROLES),
  asyncHandler(async (req, res) => {
    const invoiceId = req.params.invoiceId;
    if (!invoiceId) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Invoice not found.' } });
      return;
    }
    const result = await voidInvoiceService(
      {
        tenantId: req.context!.tenantId,
        userId: req.context!.userId,
        role: req.context!.role,
      },
      invoiceId,
    );
    res.json(result);
  }),
);

export default router;
