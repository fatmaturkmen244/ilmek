import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { loadConfig } from '../../config.js';
import { HttpError } from '../../middleware.js';
import { HttpLlmClient } from './http-client.js';
import { createLlmPair } from './index.js';
import { PROVIDERS } from './providers.js';

const KEY = 'gizli-anahtar-123';
const reply = {
  gemini: (t: string) => ({
    candidates: [{ content: { parts: [{ text: 'düşünce', thought: true }, { text: t }] } }],
    usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 4 },
  }),
  openai: (t: string) => ({
    choices: [{ message: { content: t } }],
    usage: { prompt_tokens: 3, completion_tokens: 4 },
  }),
  groq: (t: string) => ({
    choices: [{ message: { content: t } }],
    usage: { prompt_tokens: 3, completion_tokens: 4 },
  }),
  anthropic: (t: string) => ({
    content: [{ type: 'text', text: t }],
    usage: { input_tokens: 3, output_tokens: 4 },
  }),
};
const args = { system: 's', user: '{}', schemaName: 'x', zod: z.object({ a: z.number() }) };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function client(
  responses: (() => Response | Promise<Response>)[],
  provider: (typeof PROVIDERS)[number] = 'gemini',
) {
  let n = 0;
  const fetchMock = vi.fn<typeof fetch>(async () =>
    responses[Math.min(n++, responses.length - 1)]!(),
  );
  const onUsage = vi.fn();
  return {
    fetchMock,
    onUsage,
    llm: new HttpLlmClient({
      provider,
      apiKey: KEY,
      model: 'm',
      fetch: fetchMock,
      backoffMs: 0,
      onUsage,
    }),
  };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe('HttpLlmClient', () => {
  it.each(PROVIDERS)('%s: yanıtı çözer, anahtarı yalnızca başlıkta taşır', async (p) => {
    const { llm, fetchMock, onUsage } = client([() => json(reply[p]('```json\n{"a":1}\n```'))], p);
    await expect(llm.generateJson(args)).resolves.toEqual({ a: 1 });
    expect(onUsage).toHaveBeenCalledWith({ inputTokens: 3, outputTokens: 4 });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).not.toContain(KEY);
    expect(String(init!.body)).not.toContain(KEY);
    expect(JSON.stringify(init!.headers)).toContain(KEY);
  });

  it('bozuk JSON ve 500 sonrası en çok 2 kez yeniden dener', async () => {
    const { llm, fetchMock } = client([
      () => json({}, 500),
      () => json(reply.gemini('{bozuk')),
      () => json(reply.gemini('{"a":2}')),
    ]);
    await expect(llm.generateJson(args)).resolves.toEqual({ a: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('şemaya uymayan veya boş çıktı AI_UNAVAILABLE olur', async () => {
    const { llm, fetchMock } = client([
      () => json(reply.gemini('')),
      () => json(reply.gemini('{"a":"x"}')),
    ]);
    await expect(llm.generateJson(args)).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      retryable: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('anahtar hata iletisine, hata nesnesine ve loga sızmaz', async () => {
    const logs = [
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
      vi.spyOn(console, 'log'),
    ].map((s) => s.mockImplementation(() => undefined));
    for (const r of [
      () => json({ error: `bad key ${KEY}` }, 401),
      () => Promise.reject(new Error(`bağlantı ${KEY}`)),
    ]) {
      const err = await client([r])
        .llm.generateJson(args)
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(HttpError);
      expect(
        `${String(err)} ${(err as Error).stack} ${JSON.stringify(err)} ${String((err as Error).cause)}`,
      ).not.toContain(KEY);
    }
    expect(JSON.stringify(logs.map((l) => l.mock.calls))).not.toContain(KEY);
  });

  it('yeniden denemenin nedenini, içerik sızdırmadan loglar', async () => {
    const { llm } = client([
      () => json({ error: 'gizli gövde' }, 503),
      () => json(reply.gemini('{"a":')),
      () => json(reply.gemini('{"a":"gizli çıktı"}')),
    ]);
    await expect(llm.generateJson(args)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' });
    const log = warn.mock.calls.flat().join('\n');
    expect(log).toContain('durum 503 (deneme 1/3)');
    expect(log).toContain('yarım kaldı (deneme 2/3)');
    expect(log).toContain('şemaya uymuyor (deneme 3/3)');
    expect(log).not.toContain('gizli');
  });

  it('zaman aşımını ve 429 bekleme süresini ayırt eder', async () => {
    vi.useFakeTimers();
    try {
      const { llm, fetchMock } = client([
        () => Promise.reject(new DOMException('x', 'TimeoutError')),
        () => new Response('{}', { status: 429, headers: { 'retry-after': '7' } }),
        () => json(reply.gemini('{"a":3}')),
      ]);
      const result = llm.generateJson(args);
      await vi.advanceTimersByTimeAsync(6_900);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(200);
      await expect(result).resolves.toEqual({ a: 3 });
      const log = warn.mock.calls.flat().join('\n');
      expect(log).toContain('zaman aşımı');
      expect(log).toContain('kullanım sınırı (429)');
    } finally {
      vi.useRealTimers();
    }
  });

  it('groq: yanıt boyutunu kısar, 400 ve 429 sonrası daha çok dener', async () => {
    const { llm, fetchMock } = client(
      [
        () => json({}, 400),
        () => new Response('{}', { status: 429, headers: { 'retry-after': '0.001' } }),
        () => new Response('{}', { status: 429, headers: { 'retry-after': '0.001' } }),
        () => json(reply.groq('{"a":4}')),
      ],
      'groq',
    );
    await expect(llm.generateJson({ ...args, maxTokens: 24_000 })).resolves.toEqual({ a: 4 });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]!.body)).max_completion_tokens).toBe(5_500);
  });

  it('groq: geçersiz anahtarda yeniden denemez', async () => {
    const { llm, fetchMock } = client([() => json({}, 401)], 'groq');
    await expect(llm.generateJson(args)).rejects.toMatchObject({ retryable: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('geçersiz anahtarda yeniden denemez', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { llm, fetchMock } = client([() => json({}, 401)]);
    await expect(llm.generateJson(args)).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('yapılandırma', () => {
  it('anahtarsız live, mock içeriğe düşmez', () =>
    expect(() => createLlmPair(loadConfig({ AI_MODE: 'live' }))).toThrow(
      expect.objectContaining({ code: 'AI_UNAVAILABLE' }),
    ));
});
