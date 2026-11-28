import { Router } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema, refreshSchema } from './schema.js';
import {
  registerService,
  loginService,
  refreshService,
  logoutService,
  meService,
} from './service.js';

const router: Router = Router();

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await registerService({ email, password });
    res.status(201).json(result);
  }),
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password, tenantSlug } = req.body as {
      email: string;
      password: string;
      tenantSlug: string;
    };
    const result = await loginService({
      email,
      password,
      tenantSlug,
      ip: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
    res.json(result);
  }),
);

router.post(
  '/refresh',
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body as { refreshToken: string };
    const result = await refreshService({
      refreshToken,
      ip: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
    res.json(result);
  }),
);

router.post(
  '/logout',
  authenticate,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body as { refreshToken: string };
    await logoutService({ refreshToken });
    res.status(204).end();
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await meService({
      userId: req.context!.userId,
      tenantId: req.context!.tenantId,
      role: req.context!.role,
    });
    res.json(result);
  }),
);

export default router;
