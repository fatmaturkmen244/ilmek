import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import express, { Router } from 'express';
import request from 'supertest';
import { CONSENT_HEADER, HandoffSummaryRequestSchema, HealthResponseSchema } from '@ilmek/shared';
import { loadConfig, type AppConfig } from './config.js';
import { createApp } from './server.js';
import { errorHandler, validateBody } from './middleware.js';
import { rateLimit } from './rateLimit.js';
import { requestLogger } from './logger.js';

const app = createApp(loadConfig({ AI_MODE: 'mock' }), { logSink: () => {} });

describe('api iskeleti', () => {
  it('GET /api/health sözleşmeye uyar, güvenlik başlıkları var', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(HealthResponseSchema.parse(res.body).aiMode).toBe('mock');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rıza başlığı yoksa YZ ve müfredat uçları 403 NO_CONSENT', async () => {
    for (const p of ['/api/ai/task-pack', '/api/curriculum/map']) {
      const res = await request(app).post(p).send({});
      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        error: { code: 'NO_CONSENT', retryable: false, message: expect.any(String) },
      });
    }
  });

  it('16KB üstü gövde reddedilir', async () => {
    const res = await request(app)
      .post('/api/ai/task-pack')
      .set(CONSENT_HEADER, '1')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ x: 'a'.repeat(20_000) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('bozuk JSON ve JSON dışı içerik türü 400 BAD_REQUEST', async () => {
    const bad = await request(app)
      .post('/api/ai/x')
      .set(CONSENT_HEADER, '1')
      .set('Content-Type', 'application/json')
      .send('{bozuk');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('BAD_REQUEST');
    const text = await request(app)
      .post('/api/ai/x')
      .set(CONSENT_HEADER, '1')
      .set('Content-Type', 'text/plain')
      .send('merhaba');
    expect(text.status).toBe(400);
    expect(text.body.error.code).toBe('BAD_REQUEST');
  });

  it('bilinmeyen /api yolu 404 ve ApiError biçiminde', async () => {
    const res = await request(app).get('/api/yok');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('validateBody (strict)', () => {
  const v = express();
  v.use(express.json());
  v.post('/h', validateBody(HandoffSummaryRequestSchema), (req, res) => res.json(req.body));
  v.use(errorHandler);
  const ok = {
    grade: 4,
    subjects: ['turkce'],
    strengths: ['Okuma'],
    support: [],
    prefs: { format: 'visual' },
    phase: 'road',
    tags: [],
  };

  it('geçerli gövdeyi geçirir', async () => {
    const res = await request(v).post('/h').send(ok);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(ok);
  });
  it('bilinmeyen alanı (alias) reddeder ve değeri mesajda tekrar etmez', async () => {
    const res = await request(v)
      .post('/h')
      .send({ ...ok, alias: 'GIZLI-RUMUZ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(JSON.stringify(res.body)).not.toContain('GIZLI-RUMUZ');
  });
  it('serbest metin karakterini reddeder, değer mesajda yok', async () => {
    const res = await request(v)
      .post('/h')
      .send({ ...ok, strengths: ['ali@ornek.com'] });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('strengths');
    expect(JSON.stringify(res.body)).not.toContain('ali@ornek.com');
  });
  it('gövde yoksa kök yolu bildirir', async () => {
    const res = await request(v).post('/h');
    expect(res.status).toBe(400);
  });
});

describe('logger (gövde loglanmaz)', () => {
  it('yalnızca yöntem, yol, durum ve süre yazar', async () => {
    const lines: string[] = [];
    const a = createApp(loadConfig({ AI_MODE: 'mock' }), { logSink: (l) => lines.push(l) });
    await request(a)
      .post('/api/ai/task-pack?gizli=SORGU')
      .set(CONSENT_HEADER, '1')
      .send({ alias: 'GOVDE-ISARETI', note: 'NOT-ISARETI' });
    await request(a).get('/api/health');
    const out = lines.join('\n');
    expect(out).not.toMatch(/GOVDE-ISARETI|NOT-ISARETI|SORGU|gizli/);
    expect(lines[0]).toMatch(/^POST \/api\/ai\/task-pack \d{3} \d+\.\dms$/);
    expect(lines[1]).toMatch(/^GET \/api\/health 200 /);
  });
  it('varsayılan hedef console', () => {
    expect(typeof requestLogger()).toBe('function');
  });
});

describe('hız sınırı', () => {
  it('dakikalık sınırı aşınca 429 RATE_LIMITED, retryable; pencere sonunda sıfırlanır', async () => {
    let t = 0;
    const r = express();
    r.use(rateLimit({ perMinute: 2, now: () => t }));
    r.get('/', (_q, s) => s.json({ ok: true }));
    r.use(errorHandler);
    expect((await request(r).get('/')).status).toBe(200);
    expect((await request(r).get('/')).status).toBe(200);
    const res = await request(r).get('/');
    expect(res.status).toBe(429);
    expect(res.body.error).toMatchObject({ code: 'RATE_LIMITED', retryable: true });
    t = 60_000;
    expect((await request(r).get('/')).status).toBe(200);
  });
  it('uygulamada YZ uçlarına uygulanır, health a uygulanmaz', async () => {
    const a = createApp(loadConfig({ AI_MODE: 'mock', RATE_LIMIT_PER_MIN: '1' }), {
      logSink: () => {},
    });
    await request(a).post('/api/ai/x').set(CONSENT_HEADER, '1').send({});
    expect((await request(a).post('/api/ai/x').set(CONSENT_HEADER, '1').send({})).status).toBe(429);
    expect((await request(a).get('/api/health')).status).toBe(200);
    expect((await request(a).get('/api/health')).status).toBe(200);
  });
});

describe('CORS', () => {
  it('geliştirmede yalnızca izinli kaynağa açık', async () => {
    const res = await request(app)
      .options('/api/ai/task-pack')
      .set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-headers']).toContain(CONSENT_HEADER);
    const other = await request(app).get('/api/health').set('Origin', 'http://kotu.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('üretimde CORS kapalı', async () => {
    const prod = createApp(loadConfig({ NODE_ENV: 'production', WEB_DIST: '/yok' }), {
      logSink: () => {},
    });
    const res = await request(prod).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('üretimde web sunumu', () => {
  function prodApp(): { app: express.Express; cfg: AppConfig } {
    const dist = mkdtempSync(path.join(tmpdir(), 'ilmek-dist-'));
    mkdirSync(path.join(dist, 'assets'));
    writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>İlmek</title>');
    writeFileSync(path.join(dist, 'sw.js'), 'self.x=1');
    writeFileSync(path.join(dist, 'assets', 'app-abc.js'), 'console.log(1)');
    const cfg = loadConfig({ NODE_ENV: 'production', WEB_DIST: dist });
    return { app: createApp(cfg, { logSink: () => {} }), cfg };
  }

  it('index, SPA yedeği, önbellek başlıkları; /api yedeğe düşmez', async () => {
    const { app: a } = prodApp();
    const root = await request(a).get('/');
    expect(root.status).toBe(200);
    expect(root.text).toContain('İlmek');
    expect(root.headers['cache-control']).toBe('no-cache');
    const deep = await request(a).get('/ogretmen/oku');
    expect(deep.status).toBe(200);
    expect(deep.text).toContain('İlmek');
    expect((await request(a).get('/sw.js')).headers['cache-control']).toBe('no-cache');
    expect((await request(a).get('/assets/app-abc.js')).headers['cache-control']).toContain(
      'immutable',
    );
    const api = await request(a).get('/api/yok');
    expect(api.status).toBe(404);
    expect(api.body.error.code).toBe('BAD_REQUEST');
  });

  it('dist yoksa yalnızca API çalışır', async () => {
    const a = createApp(loadConfig({ NODE_ENV: 'production', WEB_DIST: '/olmayan/yol' }), {
      logSink: () => {},
    });
    expect((await request(a).get('/')).status).toBe(404);
    expect((await request(a).get('/api/health')).status).toBe(200);
  });
});

describe('config', () => {
  it('varsayılanlar', () => {
    const c = loadConfig({});
    expect(c.aiMode).toBe('off');
    expect(c.enabledSubjects).toEqual(['matematik', 'turkce']);
    expect(c.production).toBe(false);
    expect(c.corsOrigin).toBe('http://localhost:5173');
    expect(c.webDist.endsWith(path.join('web', 'dist'))).toBe(true);
    expect(c.trustProxy).toBe(0);
  });
  it('geçersiz ders reddedilir', () => {
    expect(() => loadConfig({ ENABLED_SUBJECTS: 'tarih' })).toThrow();
  });
});

// K2 rotaları validateBody'yi Router üzerinde kullanır.
describe('validateBody Router üzerinde', () => {
  it('çalışır', async () => {
    const r = Router();
    r.post('/x', validateBody(HandoffSummaryRequestSchema), (_q, s) => s.json({ ok: true }));
    const a = express();
    a.use(express.json());
    a.use(r);
    a.use(errorHandler);
    expect((await request(a).post('/x').send({})).status).toBe(400);
  });
});
