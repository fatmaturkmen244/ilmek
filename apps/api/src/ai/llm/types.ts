import type { z } from 'zod';

export interface GenerateJsonArgs<T> {
  system: string;
  user: string;
  schemaName: string;
  zod: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmClient {
  generateJson<T>(args: GenerateJsonArgs<T>): Promise<T>;
}

/** Üretici ve bağımsız çözücü ayrı istemcilerdir; model ve yönergeleri farklı olabilir. */
export interface LlmPair {
  generator: LlmClient;
  verifier: LlmClient;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}
