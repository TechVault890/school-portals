import type { Router } from 'express';
import authRouter from '../auth/routes.js';
import tenantsRouter from '../tenants/routes.js';
import membershipsRouter from '../memberships/routes.js';
import coursesRouter from '../courses/routes.js';
import studentsRouter from '../students/routes.js';
import enrollmentsRouter from '../enrollments/routes.js';
import gradesRouter from '../grades/routes.js';

const routers: Array<{ path: string; router: Router }> = [
  { path: '/auth', router: authRouter },
  { path: '/tenants', router: tenantsRouter },
  { path: '/memberships', router: membershipsRouter },
  { path: '/courses', router: coursesRouter },
  { path: '/students', router: studentsRouter },
  { path: '/enrollments', router: enrollmentsRouter },
  { path: '/grades', router: gradesRouter },
];

export default routers;
