// X-01 / K-06: YZ açıkken giden isteklerde rumuz, not, defter id, rota yok; YZ kapalıyken /api yok.
import { test, expect } from '@playwright/test';
import { decodeDefter } from '../packages/shared/src/index';
import { ALIAS, exportCode, finishDiagnosis, generateKit, onboard, trackApi } from './helpers';

const NOTE = 'NotIsaretiE2E';

test('YZ istek gövdelerinde rumuz, not ve defter id yok', async ({ page }) => {
  const calls = trackApi(page);
  await onboard(page);
  await generateKit(page);
  await finishDiagnosis(page);
  await page.goto('/ogrenci/gorevler');
  await page.getByTestId('prepare-pack-button').click();
  await expect(page.getByRole('button', { name: 'Başla' }).first()).toBeVisible();

  // Öğretmen not yazar ve devir özeti ister
  await page.goto('/ogretmen');
  await page.getByTestId('teacher-role-sender').click();
  await page.goto('/ogretmen/duzenle');
  await page.getByLabel('Öğretmen notu').fill(NOTE);
  await page.getByRole('button', { name: /notu kaydet/i }).click();
  await page.getByTestId('handoff-generate').click();
  await expect(page.getByTestId('handoff-status')).toHaveAttribute('data-status', 'draft');

  const dec = await decodeDefter(await exportCode(page));
  if (!dec.ok) throw new Error('decode');
  const posts = calls.filter((c) => c.method === 'POST');
  expect(posts.map((c) => c.path)).toEqual(
    expect.arrayContaining([
      '/api/curriculum/map',
      '/api/ai/diagnostic-kit',
      '/api/ai/task-pack',
      '/api/ai/handoff-summary',
    ]),
  );
  for (const c of posts) {
    expect(c.body).not.toContain(ALIAS);
    expect(c.body).not.toContain(NOTE);
    expect(c.body).not.toContain(dec.defter.id);
    expect(c.body).not.toMatch(/"(alias|note|routeCodes|leftAt|returnedAt|updatedAt|rev)"\s*:/);
  }
});

test('YZ kapatılınca hiçbir /api isteği yapılmaz', async ({ page }) => {
  await onboard(page);
  await page.goto('/ayarlar');
  await page.getByTestId('toggle-ai').click();
  await expect(page.getByTestId('toggle-ai')).toHaveText(/YZ Aç/);
  await expect(page.getByTestId('ai-mode-badge')).toContainText(/kapalı/i);
  const calls = trackApi(page);
  for (const path of ['/', '/ogrenci/teshis', '/ogrenci/gorevler', '/ogretmen', '/ayarlar']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(calls).toEqual([]);
});
