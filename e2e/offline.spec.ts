// X-01: kurulum sonrası çevrimdışı teşhis ve görev oynatma (KR-6).
import { test, expect } from '@playwright/test';
import {
  finishDiagnosis,
  finishTask,
  generateKit,
  onboard,
  trackApi,
  waitForServiceWorker,
} from './helpers';

test('kit ve paket çevrimiçi iner, çevrimdışı yenilemeden sonra oynanır, ağ isteği olmaz', async ({
  page,
  context,
}) => {
  const calls = trackApi(page);
  await onboard(page);
  await waitForServiceWorker(page);

  // Teşhis: kit çevrimiçi üretilir, sonra internet kesilir
  await generateKit(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  const before = calls.length;
  await page.getByRole('button', { name: /keşfe başla/i }).click();
  await expect(page.getByTestId('diagnosis-player')).toBeVisible();
  await finishDiagnosis(page);
  // Çevrimdışı teşhis boyunca hiçbir /api isteği yapılmadı
  expect(calls.slice(before)).toEqual([]);

  // Görev paketi: çevrimiçi hazırlanır, çevrimdışı oynanır
  await context.setOffline(false);
  await page.goto('/ogrenci/gorevler');
  await page.getByTestId('prepare-pack-button').click();
  await expect(page.getByRole('button', { name: 'Başla' }).first()).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  const beforeTask = calls.length;
  await page.getByRole('button', { name: 'Başla' }).first().click();
  await finishTask(page);
  expect(calls.slice(beforeTask)).toEqual([]);

  // Sonuç defterde: ana ekran çevrimdışı açılır
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Merhaba/ })).toBeVisible();
});

test('internet yokken ve paket yokken görev oynatıcı açılmaz (sahte içerik yok)', async ({
  page,
  context,
}) => {
  await onboard(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.goto('/ogrenci/gorevler');
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await expect(page.getByTestId('task-player')).toHaveCount(0);
});
