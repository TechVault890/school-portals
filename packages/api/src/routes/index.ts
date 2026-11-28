import type { Router } from 'express';
import authRouter from '../auth/routes.js';

const routers: Router[] = [authRouter];

export default routers;
