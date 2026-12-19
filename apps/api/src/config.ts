// Sunucu yapılandırması (02 bölüm 6). Değerler ortam değişkenlerinden okunur, .env repoya girmez.
import { fileURLToPath } from 'node:url';
import { loadDotenvFiles } from './env.js';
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
  NODE_ENV: z.string().default('development'),
  /** Yalnızca geliştirmede CORS izinli kaynak. Üretimde CORS kapalıdır (aynı köken). */
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  /** Üretimde sunulacak web derlemesi. */
  WEB_DIST: z.string().optional(),
  /** Ters vekil arkasında hız sınırı için gerçek IP: 1 = bir vekil güvenilir. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

const DEFAULT_WEB_DIST = fileURLToPath(new URL('../../web/dist', import.meta.url));

export interface AppConfig {
  port: number;
  aiMode: AiMode;
  llm: { provider?: string; apiKey?: string; model?: string; verifierModel?: string };
  enabledSubjects: Subject[];
  cacheDir: string;
  rateLimitPerMin: number;
  version: string;
  production: boolean;
  corsOrigin: string;
  webDist: string;
  trustProxy: number;
}

/**
 * Argümansız çağrıda önce kök `.env` ve `apps/api/.env` yüklenir (process.env ezilmez), sonra
 * process.env okunur. Testler açık bir env nesnesi verir; o zaman dosya okunmaz.
 */
export function loadConfig(env?: NodeJS.ProcessEnv): AppConfig {
  if (env === undefined) loadDotenvFiles();
  const e = EnvSchema.parse(env ?? process.env);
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
    production: e.NODE_ENV === 'production',
    corsOrigin: e.CORS_ORIGIN,
    webDist: e.WEB_DIST ?? DEFAULT_WEB_DIST,
    trustProxy: e.TRUST_PROXY,
  };
}
