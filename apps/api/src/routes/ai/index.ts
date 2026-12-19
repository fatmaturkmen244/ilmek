// K2. Rıza denetimi bu rotalardan önce K1'in requireConsent ara katmanında yapılır (routes/index.ts).
import type { Router } from 'express';
import {
  DiagnosticKitRequestSchema,
  HandoffSummaryRequestSchema,
  TaskPackRequestSchema,
  type HandoffSummaryResponse,
} from '@ilmek/shared';
import { parseBody } from '../../ai/body.js';
import { createServices } from '../../ai/index.js';
import type { LlmPair } from '../../ai/llm/index.js';
import { getDiagnosticKit } from '../../ai/services/diagnostic-kit.js';
import { getHandoffSummary } from '../../ai/services/handoff-summary.js';
import { getTaskPack } from '../../ai/services/task-pack.js';
import type { AppConfig } from '../../config.js';
import { registerCurriculumRoutes } from '../curriculum/index.js';

export interface AiRouteDeps {
  config: AppConfig;
  /** Yalnızca testler verir. */
  llm?: LlmPair;
}

export function registerAiRoutes(router: Router, { config, llm }: AiRouteDeps): void {
  const services = createServices(config, llm);

  registerCurriculumRoutes(router, services);

  router.post('/ai/diagnostic-kit', async (req, res) => {
    res.json(await getDiagnosticKit(services(), parseBody(DiagnosticKitRequestSchema, req.body)));
  });

  router.post('/ai/task-pack', async (req, res) => {
    res.json(await getTaskPack(services(), parseBody(TaskPackRequestSchema, req.body)));
  });

  router.post('/ai/handoff-summary', async (req, res) => {
    const lines = await getHandoffSummary(
      services(),
      parseBody(HandoffSummaryRequestSchema, req.body),
    );
    res.json({ lines, mode: config.aiMode } satisfies HandoffSummaryResponse);
  });
}
