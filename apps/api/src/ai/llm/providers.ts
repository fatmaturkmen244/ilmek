import { z } from 'zod';
import type { Usage } from './types.js';

export const PROVIDERS = ['gemini', 'openai', 'anthropic'] as const;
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
  request(call: ProviderCall): { url: string; headers: Record<string, string>; body: unknown };
  parse(json: unknown): { text: string; usage: Usage };
}

const count = z.number().catch(0);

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
    parse: (json) => {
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
    },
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
