import type { AppConfig } from '../config.js';
import { FileCache } from './cache/file-cache.js';
import { aiOff } from './errors.js';
import { type LlmPair, createLlmPair } from './llm/index.js';
import type { ServiceDeps } from './services/deps.js';

/** Servis bağımlılıklarını istek anında verir: YZ kapalıyken veya anahtarsızken sunucu yine açılır. */
export function createServices(config: AppConfig, llm?: LlmPair): () => ServiceDeps {
  const cache = new FileCache(config.cacheDir, config.aiMode);
  let pair = llm;
  return () => {
    if (config.aiMode === 'off') throw aiOff();
    pair ??= createLlmPair(config);
    return { llm: pair, cache, enabledSubjects: config.enabledSubjects };
  };
}
