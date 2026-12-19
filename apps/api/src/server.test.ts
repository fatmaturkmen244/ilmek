import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { HealthResponseSchema } from '@ilmek/shared';
import { loadConfig } from './config.js';
import { createApp } from './server.js';

const app = createApp(loadConfig({ AI_MODE: 'mock' }));

describe('api iskeleti', () => {
  it('GET /api/health sözleşmeye uyar', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(HealthResponseSchema.parse(res.body).aiMode).toBe('mock');
  });

  it('rıza başlığı yoksa YZ uçları 403 NO_CONSENT', async () => {
    const res = await request(app).post('/api/ai/task-pack').send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NO_CONSENT');
  });

  it('16KB üstü gövde reddedilir', async () => {
    const res = await request(app)
      .post('/api/ai/task-pack')
      .set('X-Ilmek-Consent', '1')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ x: 'a'.repeat(20_000) }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('config', () => {
  it('varsayılan AI_MODE off ve dersler matematik,turkce', () => {
    const c = loadConfig({});
    expect(c.aiMode).toBe('off');
    expect(c.enabledSubjects).toEqual(['matematik', 'turkce']);
  });
});
