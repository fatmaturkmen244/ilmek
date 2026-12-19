// Express uygulaması (K1). Sunucu kişisel veri saklamaz, payload loglamaz (KR-5).
import express, { type Express } from 'express';
import { LIMITS } from '@ilmek/shared';
import type { AppConfig } from './config.js';
import { requestLogger, type LogSink } from './logger.js';
import { apiNotFound, devCors, errorHandler, requireJson, securityHeaders } from './middleware.js';
import { buildApiRouter } from './routes/index.js';
import { serveWeb } from './static.js';

export interface AppOptions {
  /** Test için log hedefi. Varsayılan console. */
  logSink?: LogSink;
}

export function createApp(config: AppConfig, opts: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(securityHeaders);
  app.use(requestLogger(opts.logSink));
  if (!config.production) app.use('/api', devCors(config.corsOrigin));
  app.use('/api', requireJson, express.json({ limit: LIMITS.requestBodyBytes }));
  app.use('/api', buildApiRouter(config));
  app.use('/api', apiNotFound);
  if (config.production) serveWeb(app, config.webDist);
  app.use(errorHandler);
  return app;
}
