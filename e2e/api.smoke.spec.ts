// API smoke e2e (X-01): gerçek süreç olarak çalışan API'ye HTTP ile gider. AI_MODE=mock.
// Arayüzlü tam senaryolar (çevrimdışı, QR, imza) docs/E2E-TESTIDS.md ile bağlanacak.
import { test, expect } from '@playwright/test';

const CONSENT = { 'X-Ilmek-Consent': '1' };

const kitReq = {
  grade: 4,
  subject: 'matematik',
  topics: [{ id: 'm4-kesirler', title: 'Kesirler' }],
  prefs: { format: 'steps' },
};

test.describe('API smoke', () => {
  test('GET /api/health: ok, aiMode mock, güvenlik başlıkları', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, aiMode: 'mock', version: expect.any(String) });
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-powered-by']).toBeUndefined();
  });

  for (const path of [
    '/api/curriculum/map',
    '/api/ai/diagnostic-kit',
    '/api/ai/task-pack',
    '/api/ai/handoff-summary',
  ]) {
    test(`rıza başlığı yoksa ${path} → 403 NO_CONSENT`, async ({ request }) => {
      const res = await request.post(path, { data: {} });
      expect(res.status()).toBe(403);
      const body = await res.json();
      expect(body.error).toMatchObject({ code: 'NO_CONSENT', retryable: false });
    });
  }

  test('rıza başlığı "1" dışında bir değerse yine 403', async ({ request }) => {
    const res = await request.post('/api/curriculum/map', {
      data: { grade: 4, subject: 'matematik' },
      headers: { 'X-Ilmek-Consent': 'true' },
    });
    expect(res.status()).toBe(403);
  });

  for (const [field, value] of [
    ['alias', 'E2E-RUMUZ-ISARETI'],
    ['note', 'E2E-NOT-ISARETI'],
    ['id', 'fx0000000000aa'],
    ['routeCodes', ['63']],
  ] as const) {
    test(`yasak alan "${field}" reddedilir ve değer yanıtta tekrar edilmez`, async ({
      request,
    }) => {
      const res = await request.post('/api/ai/diagnostic-kit', {
        data: { ...kitReq, [field]: value },
        headers: CONSENT,
      });
      expect(res.status()).toBe(400);
      const text = await res.text();
      expect(JSON.parse(text).error.code).toBe('BAD_REQUEST');
      if (typeof value === 'string') expect(text).not.toContain(value);
    });
  }

  test('başlıkta serbest metin karakteri (e-posta) reddedilir', async ({ request }) => {
    const res = await request.post('/api/ai/diagnostic-kit', {
      data: { ...kitReq, topics: [{ id: 'm4-kesirler', title: 'ali@ornek.com' }] },
      headers: CONSENT,
    });
    expect(res.status()).toBe(400);
    expect(await res.text()).not.toContain('ali@ornek.com');
  });

  test('16KB üstü gövde reddedilir', async ({ request }) => {
    const res = await request.post('/api/ai/task-pack', {
      data: { pad: 'a'.repeat(20_000) },
      headers: CONSENT,
    });
    expect(res.status()).toBe(413);
    expect((await res.json()).error.code).toBe('BAD_REQUEST');
  });

  test('bilinmeyen /api yolu 404, ApiError biçiminde', async ({ request }) => {
    const res = await request.get('/api/yok');
    expect(res.status()).toBe(404);
    expect((await res.json()).error.code).toBe('BAD_REQUEST');
  });

  test('rızalı geçerli istek (mock) sözleşme biçiminde konu haritası döner', async ({
    request,
  }) => {
    const res = await request.post('/api/curriculum/map', {
      data: { grade: 4, subject: 'matematik' },
      headers: CONSENT,
    });
    expect(res.status()).toBe(200);
    const map = await res.json();
    expect(map).toMatchObject({ grade: 4, subject: 'matematik', alignment: 'unverified' });
    expect(map.topics.length).toBeGreaterThanOrEqual(8);
    expect(map.topics.length).toBeLessThanOrEqual(20);
  });
});
