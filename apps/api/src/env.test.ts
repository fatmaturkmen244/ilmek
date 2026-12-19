import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_ENV_FILES, loadDotenvFiles, parseDotenv } from './env.js';
import { loadConfig } from './config.js';

function tmpFile(content: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'ilmek-env-'));
  const f = path.join(dir, '.env');
  writeFileSync(f, content);
  return f;
}

describe('parseDotenv', () => {
  it('yorum, boş satır, export, tırnak ve satır sonu yorumunu işler', () => {
    const r = parseDotenv(
      [
        '# yorum',
        '',
        'A=1',
        'export B=iki',
        'C="tırnak # değil"',
        "D='tek'",
        'E=değer # yorum',
        'bozuk satır',
        'F=',
      ].join('\n'),
    );
    expect(r).toEqual({ A: '1', B: 'iki', C: 'tırnak # değil', D: 'tek', E: 'değer', F: '' });
  });
});

describe('loadDotenvFiles', () => {
  it('yalnızca tanımsız anahtarları doldurur, mevcut değerleri ezmez; ilk dosya önceliklidir', () => {
    const api = tmpFile('AI_MODE=mock\nLLM_API_KEY=sk-dosya-api\n');
    const root = tmpFile('AI_MODE=live\nLLM_MODEL=model-kok\nPORT=9999\n');
    const env: NodeJS.ProcessEnv = { PORT: '1234' };
    const loaded = loadDotenvFiles([api, root], env);
    expect(env).toEqual({
      PORT: '1234',
      AI_MODE: 'mock',
      LLM_API_KEY: 'sk-dosya-api',
      LLM_MODEL: 'model-kok',
    });
    // dönüşte yalnızca anahtar adları var, değerler yok
    expect(loaded.sort()).toEqual(['AI_MODE', 'LLM_API_KEY', 'LLM_MODEL']);
    expect(JSON.stringify(loaded)).not.toContain('sk-dosya-api');
  });

  it('dosya yoksa hata vermez', () => {
    const env: NodeJS.ProcessEnv = {};
    expect(loadDotenvFiles(['/olmayan/.env'], env)).toEqual([]);
    expect(env).toEqual({});
  });

  it('varsayılan yollar apps/api/.env ve kök .env', () => {
    const [api, root] = DEFAULT_ENV_FILES;
    expect(api?.endsWith(path.join('apps', 'api', '.env'))).toBe(true);
    expect(root).toBe(path.join(path.dirname(path.dirname(path.dirname(api ?? ''))), '.env'));
  });

  it('yüklenen değerler loadConfig ile okunur', () => {
    const f = tmpFile('AI_MODE=mock\nRATE_LIMIT_PER_MIN=7\nLLM_API_KEY=sk-gizli\n');
    const env: NodeJS.ProcessEnv = {};
    loadDotenvFiles([f], env);
    const c = loadConfig(env);
    expect(c.aiMode).toBe('mock');
    expect(c.rateLimitPerMin).toBe(7);
    expect(c.llm.apiKey).toBe('sk-gizli');
  });
});
