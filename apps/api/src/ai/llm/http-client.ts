import { HttpError } from '../../middleware.js';
import { aiMisconfigured, aiUnavailable } from '../errors.js';
import { type Provider, PROVIDER_SPECS } from './providers.js';
import type { GenerateJsonArgs, LlmClient, Usage } from './types.js';

export interface HttpClientOptions {
  provider: Provider;
  apiKey: string;
  model: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
  backoffMs?: number;
  /** 429 sonrası bekleme; sağlayıcı Retry-After gönderirse o kullanılır. */
  rateLimitWaitMs?: number;
  onUsage?: (usage: Usage) => void;
}

const MAX_RETRIES = 2;
const MAX_RATE_LIMIT_WAIT_MS = 60_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function failureReason(stage: 'request' | 'response' | 'json' | 'schema', err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'TimeoutError' || name === 'AbortError') return 'zaman aşımı';
  if (stage === 'request') return 'bağlantı kurulamadı';
  if (stage === 'response') return 'beklenmeyen yanıt biçimi';
  return stage === 'json' ? 'yanıt JSON değil veya yarım kaldı' : 'JSON istenen şemaya uymuyor';
}

/** Model bazen JSON'u kod bloğuna sarar. */
function parseJsonText(text: string): unknown {
  return JSON.parse(
    text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, ''),
  );
}

/**
 * Hatalar sabit metinli HttpError'a çevrilir. Sağlayıcının hata gövdesi, istek ve anahtar
 * ne loglanır ne de hataya `cause` olarak eklenir. Loga yalnızca sabit bir neden ve durum kodu yazılır.
 */
export class HttpLlmClient implements LlmClient {
  constructor(private readonly opt: HttpClientOptions) {}

  async generateJson<T>(args: GenerateJsonArgs<T>): Promise<T> {
    const {
      provider,
      apiKey,
      model,
      timeoutMs = 120_000,
      backoffMs = 600,
      rateLimitWaitMs = 20_000,
    } = this.opt;
    const spec = PROVIDER_SPECS[provider];
    const maxRetries = spec.maxRetries ?? MAX_RETRIES;
    const req = spec.request({
      apiKey,
      model,
      system: args.system,
      user: args.user,
      temperature: args.temperature,
      maxTokens: args.maxTokens ?? 16_384,
    });

    let waitMs = 0;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attempt > 0) await sleep(waitMs);
      waitMs = backoffMs * 2 ** attempt;
      let reason: string;
      let stage: 'request' | 'response' | 'json' | 'schema' = 'request';
      try {
        const res = await (this.opt.fetch ?? fetch)(req.url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...req.headers },
          body: JSON.stringify(req.body),
          signal: AbortSignal.timeout(timeoutMs),
        });
        const { status } = res;
        if (res.ok) {
          stage = 'response';
          const { text, usage } = spec.parse(await res.json());
          this.opt.onUsage?.(usage);
          stage = 'json';
          const json = parseJsonText(text);
          stage = 'schema';
          return args.zod.parse(json);
        }
        if (status === 429) {
          const retryAfterMs = Number(res.headers.get('retry-after')) * 1000;
          waitMs = Math.min(retryAfterMs || rateLimitWaitMs, MAX_RATE_LIMIT_WAIT_MS);
        }
        reason = status === 429 ? 'kullanım sınırı (429)' : `durum ${status}`;
        // Anahtar, model adı veya istek hatası yeniden denemeyle düzelmez.
        const retryable =
          status === 408 || status === 429 || (status === 400 && spec.retryBadRequest);
        if (status >= 400 && status < 500 && !retryable) {
          console.warn('[ai] sağlayıcı isteği reddetti', status);
          throw aiMisconfigured();
        }
      } catch (err) {
        if (err instanceof HttpError) throw err;
        reason = failureReason(stage, err);
      }
      console.warn(`[ai] ${args.schemaName}: ${reason} (deneme ${attempt + 1}/${maxRetries + 1})`);
    }
    throw aiUnavailable();
  }
}
