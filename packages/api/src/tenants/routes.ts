import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTenantSchema } from './schema.js';
import { createTenantService, getCurrentTenantService } from './service.js';

const router: Router = Router();

router.post(
  '',
  authenticate,
  authorize('PLATFORM_SUPER_ADMIN'),
  validate(createTenantSchema),
  asyncHandler(async (req, res) => {
    const result = await createTenantService(
      { userId: req.context!.userId },
      req.body as { name: string; slug: string; legalName?: string },
    );
    res.status(201).json(result);
  }),
);

router.get(
  '/current',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await getCurrentTenantService({
      tenantId: req.context!.tenantId,
    });
    res.json(result);
  }),
);

export default router;
