import express from 'express';
import type { Application } from 'express';
import cors from 'cors';
import { requestId } from './middleware/request-id.js';
import { errorHandler } from './middleware/error-handler.js';
import routers from './routes/index.js';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', true);

  app.use(requestId);
  app.use(
    cors({
      origin: process.env.API_PUBLIC_URL ?? process.env.WEB_PUBLIC_URL ?? '*',
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  for (const { path, router } of routers) {
    app.use(`/api${path}`, router);
  }

  app.use(errorHandler);

  return app;
}
