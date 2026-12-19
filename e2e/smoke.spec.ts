import { test, expect } from '@playwright/test';

test('uygulama boş açılır (KR-1: hazır öğrenci/içerik yok)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Yoldaş Sınıf' })).toBeVisible();
});
