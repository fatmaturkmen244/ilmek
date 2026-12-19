import type { Router } from 'express';
import type { HealthResponse } from '@ilmek/shared';
import type { AppConfig } from '../config.js';

export function registerHealthRoute(router: Router, config: AppConfig): void {
  router.get('/health', (_req, res) => {
    const body: HealthResponse = { ok: true, aiMode: config.aiMode, version: config.version };
    res.json(body);
  });
}
