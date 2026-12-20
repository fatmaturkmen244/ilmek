import { test, expect } from '@playwright/test';
import { chooseStudent } from './helpers';

test('uygulama boş açılır (KR-1: hazır öğrenci/içerik yok)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'İlmek' })).toBeVisible();
});

test('rıza verilmeden açılışta hiçbir /api isteği yapılmaz (KR-5)', async ({ page }) => {
  const apiCalls: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api')) apiCalls.push(r.url());
  });
  await chooseStudent(page);
  await expect(page.getByTestId('onboarding-start')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(apiCalls).toEqual([]);
});

test('ana sayfa rol seçtirir; her bölüm yalnızca kendi sekmesini gösterir, seçim hatırlanır', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('device-role-choice')).toBeVisible();
  await expect(page.getByTestId('nav-student')).toHaveCount(0);
  await expect(page.getByTestId('nav-teacher')).toHaveCount(0);

  await page.getByTestId('device-role-teacher').click();
  await expect(page).toHaveURL(/\/ogretmen$/);
  await expect(page.getByTestId('teacher-gate')).toBeVisible();
  await expect(page.getByTestId('nav-teacher')).toBeVisible();
  await expect(page.getByTestId('nav-student')).toHaveCount(0);

  // Yeniden açılışta cihaz öğretmen panelini hatırlar
  await page.goto('/');
  await expect(page).toHaveURL(/\/ogretmen$/);

  // Ayarlar'dan değiştirince ana sayfa yeniden sorar
  await page.getByTestId('nav-settings').click();
  await page.getByTestId('settings-change-role').click();
  await expect(page.getByTestId('device-role-choice')).toBeVisible();
  await page.getByTestId('device-role-student').click();
  await expect(page.getByTestId('onboarding-start')).toBeVisible();
  await expect(page.getByTestId('nav-teacher')).toHaveCount(0);
});
