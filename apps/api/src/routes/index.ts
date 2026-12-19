// Rota kayıt noktası (K1). YZ ve müfredat rotaları K2'nin registerAiRoutes fonksiyonundan gelir.
import { Router } from 'express';
import type { AppConfig } from '../config.js';
import { requireConsent } from '../middleware.js';
import { registerHealthRoute } from './health.js';
import { registerAiRoutes } from './ai/index.js';

export function buildApiRouter(config: AppConfig): Router {
  const router = Router();
  registerHealthRoute(router, config);
  router.use(['/ai', '/curriculum'], requireConsent);
  registerAiRoutes(router, { config });
  return router;
}
