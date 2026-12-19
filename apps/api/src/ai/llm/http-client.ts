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
  onUsage?: (usage: Usage) => void;
}

const MAX_RETRIES = 2;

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
 * ne loglanır ne de hataya `cause` olarak eklenir.
 */
export class HttpLlmClient implements LlmClient {
  constructor(private readonly opt: HttpClientOptions) {}

  async generateJson<T>(args: GenerateJsonArgs<T>): Promise<T> {
    const { provider, apiKey, model, timeoutMs = 45_000, backoffMs = 600 } = this.opt;
    const spec = PROVIDER_SPECS[provider];
    const req = spec.request({
      apiKey,
      model,
      system: args.system,
      user: args.user,
      temperature: args.temperature,
      maxTokens: args.maxTokens ?? 8192,
    });

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, backoffMs * 2 ** (attempt - 1)));
      let status: number;
      try {
        const res = await (this.opt.fetch ?? fetch)(req.url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...req.headers },
          body: JSON.stringify(req.body),
          signal: AbortSignal.timeout(timeoutMs),
        });
        status = res.status;
        if (res.ok) {
          const { text, usage } = spec.parse(await res.json());
          this.opt.onUsage?.(usage);
          return args.zod.parse(parseJsonText(text));
        }
      } catch {
        continue; // ağ, zaman aşımı, bozuk JSON veya şema: yeniden dene
      }
      // Anahtar, model adı veya istek hatası yeniden denemeyle düzelmez.
      if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
        console.warn('[ai] sağlayıcı isteği reddetti', status);
        throw aiMisconfigured();
      }
    }
    throw aiUnavailable();
  }
}
