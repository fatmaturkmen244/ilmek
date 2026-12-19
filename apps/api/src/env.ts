// .env yükleyici (K1). Ek paket kullanmaz. Mevcut process.env değerlerini ASLA ezmez, dosya yoksa
// sessizce geçer. Değerler hiçbir koşulda loglanmaz veya hata mesajına yazılmaz (API anahtarı).
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Öncelik sırası: önce apps/api/.env, sonra kök .env (önce yüklenen kazanır). */
export const DEFAULT_ENV_FILES = [
  fileURLToPath(new URL('../.env', import.meta.url)),
  fileURLToPath(new URL('../../../.env', import.meta.url)),
];

/** KEY=VALUE satırlarını ayrıştırır: # yorum, boş satır, `export ` öneki, tek/çift tırnak. */
export function parseDotenv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue; // bozuk satır: değeri yankılamadan atla
    const key = m[1] as string;
    let value = (m[2] as string).trim();
    const q = value[0];
    if ((q === '"' || q === "'") && value.endsWith(q) && value.length >= 2) {
      value = value.slice(1, -1);
      if (q === '"') value = value.replace(/\\n/g, '\n');
    } else {
      value = value.replace(/\s+#.*$/, ''); // tırnaksız değerde satır sonu yorumu
    }
    out[key] = value;
  }
  return out;
}

/**
 * Dosyaları sırayla yükler; yalnızca `env`de TANIMSIZ anahtarları doldurur.
 * Dönüş: yüklenen anahtar ADLARI (değerler değil), yalnızca test/teşhis için.
 */
export function loadDotenvFiles(
  files: readonly string[] = DEFAULT_ENV_FILES,
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const loaded: string[] = [];
  for (const file of files) {
    if (!existsSync(file)) continue;
    let text: string;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const [key, value] of Object.entries(parseDotenv(text))) {
      if (env[key] === undefined) {
        env[key] = value;
        loaded.push(key);
      }
    }
  }
  return loaded;
}
