// Sunucu yapılandırması (02 bölüm 6). Değerler ortam değişkenlerinden okunur, .env repoya girmez.
import { z } from 'zod';
import {
  AiModeSchema,
  DEFAULT_ENABLED_SUBJECTS,
  SubjectSchema,
  type AiMode,
  type Subject,
} from '@ilmek/shared';

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8787),
  AI_MODE: AiModeSchema.default('off'),
  LLM_PROVIDER: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().optional(),
  LLM_VERIFIER_MODEL: z.string().optional(),
  ENABLED_SUBJECTS: z.string().default(DEFAULT_ENABLED_SUBJECTS.join(',')),
  CACHE_DIR: z.string().default('./.cache'),
  RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(30),
});

export interface AppConfig {
  port: number;
  aiMode: AiMode;
  llm: { provider?: string; apiKey?: string; model?: string; verifierModel?: string };
  enabledSubjects: Subject[];
  cacheDir: string;
  rateLimitPerMin: number;
  version: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const e = EnvSchema.parse(env);
  const enabledSubjects = z
    .array(SubjectSchema)
    .min(1)
    .parse(
      e.ENABLED_SUBJECTS.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
  return {
    port: e.PORT,
    aiMode: e.AI_MODE,
    llm: {
      provider: e.LLM_PROVIDER,
      apiKey: e.LLM_API_KEY,
      model: e.LLM_MODEL,
      verifierModel: e.LLM_VERIFIER_MODEL,
    },
    enabledSubjects,
    cacheDir: e.CACHE_DIR,
    rateLimitPerMin: e.RATE_LIMIT_PER_MIN,
    version: '0.0.0',
  };
}
