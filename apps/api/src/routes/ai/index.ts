// K2'ye ait. K1 bu dosyayı yalnızca M0'da stub olarak oluşturdu.
// K2: POST /curriculum/map, /ai/diagnostic-kit, /ai/task-pack, /ai/handoff-summary rotalarını buraya kaydet.
// Rıza denetimi (X-Ilmek-Consent) bu router'a gelmeden önce K1 tarafından uygulanır.
import type { Router } from 'express';
import type { AppConfig } from '../../config.js';

export interface AiRouteDeps {
  config: AppConfig;
}

export function registerAiRoutes(_router: Router, _deps: AiRouteDeps): void {
  // Henüz rota yok (M1/M2, K2).
}
