import type { AppConfig } from '../../config.js';
import { aiMisconfigured, aiOff } from '../errors.js';
import { HttpLlmClient } from './http-client.js';
import { MockLlmClient } from './mock.js';
import { PROVIDERS } from './providers.js';
import type { LlmPair, Usage } from './types.js';

export function createLlmPair(config: AppConfig, onUsage?: (usage: Usage) => void): LlmPair {
  if (config.aiMode === 'off') throw aiOff();
  if (config.aiMode === 'mock') {
    const mock = new MockLlmClient();
    return { generator: mock, verifier: mock };
  }
  const { apiKey, model, verifierModel } = config.llm;
  const provider = PROVIDERS.find((p) => p === config.llm.provider?.trim().toLowerCase());
  if (!provider || !apiKey || !model) throw aiMisconfigured();
  const base = { provider, apiKey, onUsage };
  return {
    generator: new HttpLlmClient({ ...base, model }),
    verifier: new HttpLlmClient({ ...base, model: verifierModel || model }),
  };
}

export type { LlmClient, LlmPair, Usage } from './types.js';
