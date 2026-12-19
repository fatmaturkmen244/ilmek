import { z } from 'zod';
import type { Usage } from './types.js';

export const PROVIDERS = ['gemini', 'openai', 'anthropic', 'groq'] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface ProviderCall {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  temperature?: number | undefined;
  maxTokens: number;
}

interface ProviderSpec {
  /** Varsayılan 2 (http-client.ts). */
  maxRetries?: number;
  /** Groq, model geçersiz JSON yazınca 400 döner; bu yeniden denemeyle düzelebilir. */
  retryBadRequest?: boolean;
  request(call: ProviderCall): { url: string; headers: Record<string, string>; body: unknown };
  parse(json: unknown): { text: string; usage: Usage };
}

const count = z.number().catch(0);

const GROQ_MAX_TOKENS = 5_500;
/** Ücretsiz katman dakikada 8.000 token; tek istek bunu aşarsa 413 ile tümden reddedilir. */
const GROQ_REQUEST_BUDGET = 7_600;

function groqMaxTokens(call: ProviderCall): number {
  const promptTokens = Math.ceil((call.system.length + call.user.length) / 2.7); // Türkçe için temkinli tahmin
  return Math.min(
    call.maxTokens,
    GROQ_MAX_TOKENS,
    Math.max(2_500, GROQ_REQUEST_BUDGET - promptTokens),
  );
}

const parseChatCompletion: ProviderSpec['parse'] = (json) => {
  const r = z
    .object({
      choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
      usage: z.object({ prompt_tokens: count, completion_tokens: count }).optional(),
    })
    .parse(json);
  return {
    text: r.choices[0]!.message.content,
    usage: {
      inputTokens: r.usage?.prompt_tokens ?? 0,
      outputTokens: r.usage?.completion_tokens ?? 0,
    },
  };
};

// Anahtar her zaman başlıkta gider; URL'ye konursa erişim günlüklerine sızabilir.
export const PROVIDER_SPECS: Record<Provider, ProviderSpec> = {
  gemini: {
    request: ({ apiKey, model, system, user, temperature, maxTokens }) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      headers: { 'x-goog-api-key': apiKey },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature,
          maxOutputTokens: maxTokens,
        },
      },
    }),
    parse: (json) => {
      const r = z
        .object({
          candidates: z
            .array(
              z.object({
                content: z.object({
                  parts: z.array(
                    z.object({ text: z.string().optional(), thought: z.boolean().optional() }),
                  ),
                }),
              }),
            )
            .min(1),
          usageMetadata: z
            .object({ promptTokenCount: count, candidatesTokenCount: count })
            .optional(),
        })
        .parse(json);
      return {
        text: r.candidates[0]!.content.parts.filter((p) => !p.thought)
          .map((p) => p.text ?? '')
          .join(''),
        usage: {
          inputTokens: r.usageMetadata?.promptTokenCount ?? 0,
          outputTokens: r.usageMetadata?.candidatesTokenCount ?? 0,
        },
      };
    },
  },
  openai: {
    request: ({ apiKey, model, system, user, temperature, maxTokens }) => ({
      url: 'https://api.openai.com/v1/chat/completions',
      headers: { authorization: `Bearer ${apiKey}` },
      body: {
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        temperature,
        max_completion_tokens: maxTokens,
      },
    }),
    parse: parseChatCompletion,
  },
  // OpenAI uyumlu uç nokta. Ücretsiz katmanda dakikalık token sınırı dar ve istenen üst sınır da
  // bu kotadan düşebildiği için yanıt boyutu kısılır, sınır dolunca daha çok kez beklenir.
  groq: {
    maxRetries: 4,
    retryBadRequest: true,
    request: (call) => ({
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: { authorization: `Bearer ${call.apiKey}` },
      body: {
        model: call.model,
        messages: [
          { role: 'system', content: call.system },
          { role: 'user', content: call.user },
        ],
        response_format: { type: 'json_object' },
        temperature: call.temperature,
        max_completion_tokens: groqMaxTokens(call),
        ...(call.model.includes('gpt-oss')
          ? { reasoning_effort: 'medium', include_reasoning: false }
          : {}),
      },
    }),
    parse: parseChatCompletion,
  },
  anthropic: {
    request: ({ apiKey, model, system, user, temperature, maxTokens }) => ({
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: {
        model,
        system,
        messages: [{ role: 'user', content: user }],
        temperature,
        max_tokens: maxTokens,
      },
    }),
    parse: (json) => {
      const r = z
        .object({
          content: z.array(z.object({ type: z.string(), text: z.string().optional() })).min(1),
          usage: z.object({ input_tokens: count, output_tokens: count }).optional(),
        })
        .parse(json);
      return {
        text: r.content
          .filter((c) => c.type === 'text')
          .map((c) => c.text ?? '')
          .join(''),
        usage: {
          inputTokens: r.usage?.input_tokens ?? 0,
          outputTokens: r.usage?.output_tokens ?? 0,
        },
      };
    },
  },
};
