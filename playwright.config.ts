import { defineConfig, devices } from '@playwright/test';

// Uçtan uca testler (X-01, K1). Testler AI_MODE=mock ile ve yalnızca fixture verisiyle çalışır.
// İki sunucu: API (8787, mock YZ) ve web önizleme (4173, /api isteklerini API'ye yönlendirmez;
// API testleri doğrudan 8787'ye gider).
export const API_URL = 'http://localhost:8787';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'on-first-retry' },
  projects: [
    { name: 'api', testMatch: /api\..*\.spec\.ts/, use: { baseURL: API_URL } },
    {
      name: 'chromium',
      testIgnore: /api\..*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @ilmek/api start',
      url: `${API_URL}/api/health`,
      env: { AI_MODE: 'mock', PORT: '8787', RATE_LIMIT_PER_MIN: '1000', CACHE_DIR: './.cache/e2e' },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command:
        'pnpm --filter @ilmek/web build && pnpm --filter @ilmek/web preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
