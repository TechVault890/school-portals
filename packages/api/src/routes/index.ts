import type { Router } from 'express';
import authRouter from '../auth/routes.js';
import tenantsRouter from '../tenants/routes.js';
import membershipsRouter from '../memberships/routes.js';

const routers: Array<{ path: string; router: Router }> = [
  { path: '/auth', router: authRouter },
  { path: '/tenants', router: tenantsRouter },
  { path: '/memberships', router: membershipsRouter },
];

export default routers;
