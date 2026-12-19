import { defineConfig, devices } from '@playwright/test';

// Uçtan uca testler (X-01, K1). Testler AI_MODE=mock ile ve yalnızca test verisiyle çalışır.
// Üretimdeki gibi tek sunucu: API, derlenmiş PWA'yı (apps/web/dist) da sunar. Böylece /api ve
// service worker aynı kökendedir; çevrimdışı senaryolar gerçek SW ile çalışır.
export const BASE_URL = 'http://localhost:8787';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: BASE_URL, trace: 'on-first-retry' },
  projects: [
    { name: 'api', testMatch: /api\..*\.spec\.ts/ },
    { name: 'chromium', testIgnore: /api\..*\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'pnpm --filter @ilmek/web build && pnpm --filter @ilmek/api start',
    url: `${BASE_URL}/api/health`,
    env: {
      NODE_ENV: 'production',
      AI_MODE: 'mock',
      PORT: '8787',
      RATE_LIMIT_PER_MIN: '10000',
      CACHE_DIR: './.cache/e2e',
    },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
