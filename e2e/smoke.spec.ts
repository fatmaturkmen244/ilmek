import { test, expect } from '@playwright/test';

test('uygulama boş açılır (KR-1: hazır öğrenci/içerik yok)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'İlmek' })).toBeVisible();
  await expect(page.getByTestId('device-role-choice')).toBeVisible();
});

test('rıza verilmeden açılışta hiçbir /api isteği yapılmaz (KR-5)', async ({ page }) => {
  const apiCalls: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api')) apiCalls.push(r.url());
  });
  await page.goto('/');
  await page.getByTestId('device-role-student').click();
  await expect(page.getByTestId('onboarding-start')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(apiCalls).toEqual([]);
});
