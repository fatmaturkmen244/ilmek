// X-01 / E-04 / K-02: öğretmen onaylar ve imzalar → alan öğretmen signed_valid görür;
// devir bloğu elle değişirse signature_invalid; çocuk sonradan görev yaparsa imza geçerli kalır
// ve "onaydan sonra ilerleme" notu görünür.
import { test, expect, type Page } from '@playwright/test';
import { decodeDefter, encodeDefter } from '../packages/shared/src/index';
import { exportCode, finishTask, onboard, receive } from './helpers';

async function approveAndSign(page: Page): Promise<string> {
  await page.goto('/ogretmen');
  await page.getByTestId('teacher-role-sender').click();
  await page.goto('/ogretmen/duzenle');
  await page.getByTestId('handoff-generate').click();
  await expect(page.getByTestId('handoff-status')).toHaveAttribute('data-status', 'draft');
  await page.getByTestId('handoff-approve-sign').click();
  await expect(page.getByTestId('handoff-status')).toHaveAttribute('data-status', 'approved');
  await expect(page.getByTestId('verify-banner')).toHaveAttribute('data-status', 'signed_valid');
  return exportCode(page);
}

test('imzalı defter alan öğretmende signed_valid, ilerleme notu yok', async ({ page, browser }) => {
  await onboard(page);
  const code = await approveAndSign(page);

  const receiver = await (await browser.newContext()).newPage();
  await receive(receiver, code);
  await expect(receiver.getByTestId('verify-banner')).toHaveAttribute(
    'data-status',
    'signed_valid',
  );
  await expect(receiver.getByTestId('verify-post-sign-progress')).toHaveCount(0);
  await expect(receiver.getByTestId('first-day-card')).toBeVisible();
});

test('devir özetinde tek karakter elle değişirse signature_invalid', async ({ page, browser }) => {
  await onboard(page);
  const code = await approveAndSign(page);

  const dec = await decodeDefter(code);
  if (!dec.ok) throw new Error('decode');
  const d = dec.defter;
  const line = d.handoff.lines[0];
  const tampered = {
    ...d,
    handoff: {
      ...d.handoff,
      lines: [line.slice(0, -1) + (line.endsWith('x') ? 'y' : 'x'), d.handoff.lines[1]] as [
        string,
        string,
      ],
    },
  };
  // CRC yeniden hesaplanır (bozuk QR değil, kasıtlı değişiklik); imza aynı kalır
  const forged = encodeDefter(tampered).code;

  const receiver = await (await browser.newContext()).newPage();
  await receive(receiver, forged);
  await expect(receiver.getByTestId('verify-banner')).toHaveAttribute(
    'data-status',
    'signature_invalid',
  );
});

test('imzadan sonra çocuk görev yapar: imza geçerli, ilerleme notu görünür', async ({
  page,
  browser,
}) => {
  await onboard(page);
  await approveAndSign(page);
  // Zaman damgaları epoch saniyedir: ilerleme imzayla aynı saniyede olursa updatedAt > signedAt
  // sağlanmaz. Gerçek akışta görev dakikalar sonra yapılır; testte bir saniye beklenir.
  await page.waitForTimeout(1_100);

  await page.goto('/ogrenci/gorevler');
  await page.getByTestId('prepare-pack-button').click();
  await page.getByRole('button', { name: 'Başla' }).first().click();
  await finishTask(page);
  // Görev sonucu IndexedDB'ye yazılana kadar dışa aktarılan kodda ilerleme görünmeyebilir
  let code = '';
  await expect(async () => {
    code = await exportCode(page);
    const dec = await decodeDefter(code);
    expect(dec.ok && dec.hasPostSignProgress).toBe(true);
  }).toPass({ timeout: 20_000 });

  const receiver = await (await browser.newContext()).newPage();
  await receive(receiver, code);
  await expect(receiver.getByTestId('verify-banner')).toHaveAttribute(
    'data-status',
    'signed_valid',
  );
  await expect(receiver.getByTestId('verify-post-sign-progress')).toBeVisible();
});
