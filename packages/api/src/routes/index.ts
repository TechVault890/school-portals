import type { Router } from 'express';
import authRouter from '../auth/routes.js';
import tenantsRouter from '../tenants/routes.js';
import membershipsRouter from '../memberships/routes.js';
import coursesRouter from '../courses/routes.js';
import studentsRouter from '../students/routes.js';
import enrollmentsRouter from '../enrollments/routes.js';
import gradesRouter from '../grades/routes.js';
import invoicesRouter from '../invoices/routes.js';
import paymentsRouter from '../payments/routes.js';

const routers: Array<{ path: string; router: Router }> = [
  { path: '/auth', router: authRouter },
  { path: '/tenants', router: tenantsRouter },
  { path: '/memberships', router: membershipsRouter },
  { path: '/courses', router: coursesRouter },
  { path: '/students', router: studentsRouter },
  { path: '/enrollments', router: enrollmentsRouter },
  { path: '/grades', router: gradesRouter },
  { path: '/invoices', router: invoicesRouter },
  { path: '/payments', router: paymentsRouter },
];

export default routers;
