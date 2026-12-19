// Express uygulaması (K1). Sunucu kişisel veri saklamaz, payload loglamaz (KR-5).
import express, { type Express } from 'express';
import { LIMITS } from '@ilmek/shared';
import type { AppConfig } from './config.js';
import { errorHandler } from './middleware.js';
import { buildApiRouter } from './routes/index.js';

export function createApp(config: AppConfig): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: LIMITS.requestBodyBytes }));
  app.use('/api', buildApiRouter(config));
  app.use(errorHandler);
  return app;
}
