// X-01 / A-06: QR yedek → yerel veriyi sil → koddan geri yükle; bozuk kod net hata verir.
import { test, expect } from '@playwright/test';
import { ALIAS, corrupt, exportCode, onboard } from './helpers';

test('yedek kod alınır, cihaz silinir, koddan defter aynen geri gelir', async ({ page }) => {
  await onboard(page);
  const code = await exportCode(page);

  await page.getByTestId('clear-all-button').click();
  await page.getByTestId('confirm-dialog-ok').click();
  await expect(page.getByTestId('onboarding-start')).toBeVisible();

  await page.goto('/ayarlar');
  await expect(page.getByTestId('settings-export-qr')).toHaveCount(0);
  await page.getByTestId('settings-import-qr').click();
  await page.getByTestId('qr-import-tab-paste').click();
  await page.getByTestId('qr-import-paste').fill(code);
  await page.getByTestId('qr-import-submit').click();
  await expect(page.getByTestId('verify-banner')).toHaveAttribute('data-status', 'unsigned');

  // IndexedDB yazımı asenkron: tam sayfa yüklemesinde defter görünene kadar yeniden dene
  await expect(async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: new RegExp(ALIAS) })).toBeVisible({
      timeout: 2_000,
    });
  }).toPass({ timeout: 20_000 });
  // Geri yüklenen defterin kodu ilk yedekle aynıdır (kayıpsız)
  expect(await exportCode(page)).toBe(code);
});

test('tek karakteri bozulmuş kod BAD_CHECKSUM hatası verir, defter yüklenmez', async ({ page }) => {
  await onboard(page);
  const code = await exportCode(page);
  await page.getByTestId('settings-import-qr').click();
  await page.getByTestId('qr-import-tab-paste').click();
  await page.getByTestId('qr-import-paste').fill(corrupt(code));
  await page.getByTestId('qr-import-submit').click();
  await expect(page.getByTestId('qr-import-error')).toHaveAttribute('data-error', 'BAD_CHECKSUM');
  await expect(page.getByTestId('verify-banner')).toHaveCount(0);
});

test('önek yanlışsa BAD_PREFIX', async ({ page }) => {
  await onboard(page);
  await page.goto('/ayarlar');
  await page.getByTestId('settings-import-qr').click();
  await page.getByTestId('qr-import-tab-paste').click();
  await page.getByTestId('qr-import-paste').fill('YS1:00000000.abc');
  await page.getByTestId('qr-import-submit').click();
  await expect(page.getByTestId('qr-import-error')).toHaveAttribute('data-error', 'BAD_PREFIX');
});
