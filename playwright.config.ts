import { defineConfig, devices } from '@playwright/test';

// Uçtan uca testler (X-01, K1). Testler AI_MODE=mock ile ve yalnızca fixture verisiyle çalışır.
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      'pnpm --filter @ilmek/web build && pnpm --filter @ilmek/web preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
