import type { Router } from 'express';
import { CurriculumMapRequestSchema } from '@ilmek/shared';
import { parseBody } from '../../ai/body.js';
import { getCurriculumMap } from '../../ai/services/curriculum-map.js';
import type { ServiceDeps } from '../../ai/services/deps.js';

export function registerCurriculumRoutes(router: Router, services: () => ServiceDeps): void {
  router.post('/curriculum/map', async (req, res) => {
    res.json(await getCurriculumMap(services(), parseBody(CurriculumMapRequestSchema, req.body)));
  });
}
