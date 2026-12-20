// e2e yardımcıları. Test verisi yalnızca burada yaşar (KR-1): arayüze hazır öğrenci/içerik girmez.
import { expect, type Page, type Request } from '@playwright/test';

export const ALIAS = 'RumuzE2E';

/** Sayfanın /api isteklerini (yöntem, yol, gövde) toplar. */
export function trackApi(page: Page): { method: string; path: string; body: string }[] {
  const calls: { method: string; path: string; body: string }[] = [];
  page.on('request', (r: Request) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/api/')) {
      calls.push({ method: r.method(), path: url.pathname, body: r.postData() ?? '' });
    }
  });
  return calls;
}

/** Service worker sayfayı kontrol edene kadar bekler (çevrimdışı yenileme için şart). */
export async function waitForServiceWorker(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }
}

/** Ana sayfadaki rol seçicide öğrenciyi seçer (cihaz bunu hatırlar). */
export async function chooseStudent(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('role-choose-student').click();
  await expect(page).toHaveURL(/\/ogrenci$/);
}

/** Canlı kurulum: rol seçimi (öğrenci), rıza + YZ açık, rumuz, 4. sınıf, matematik, tercihler, konu haritası. */
export async function onboard(page: Page, alias = ALIAS): Promise<void> {
  await chooseStudent(page);
  await page.getByTestId('onboarding-start').click();
  await page.getByTestId('consent-checkbox').check();
  await page.getByTestId('ai-enable-checkbox').check();
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('alias-input').fill(alias);
  await page.getByTestId('alias-continue').click();
  await page.getByTestId('grade-4').click();
  await page.getByTestId('grade-continue').click();
  await page.getByTestId('subjects-continue').click();
  await page.getByTestId('prefs-finish').click();
  // Harita hazır ekranından ana ekrana geç
  await page.getByRole('button', { name: /ana ekran/i }).click();
  await expect(page.getByRole('heading', { name: new RegExp(alias) })).toBeVisible();
}

/** Teşhis kitini (çevrimiçi) üretir. */
export async function generateKit(page: Page): Promise<void> {
  await page.goto('/ogrenci/teshis');
  await page.getByTestId('generate-kit-button').click();
  await expect(page.getByTestId('diagnosis-player')).toBeVisible();
}

/** Açık teşhis oynatıcısındaki soruları bitirir. */
export async function finishDiagnosis(page: Page): Promise<void> {
  const done = page.getByTestId('diagnosis-complete');
  for (let i = 0; i < 20 && !(await done.isVisible()); i++) {
    await page.getByTestId('diagnosis-option-0').click();
  }
  await expect(done).toBeVisible();
}

/** Açık görev oynatıcısında adımları geçer ve mini kontrolü bitirir. */
export async function finishTask(page: Page): Promise<void> {
  const next = page.getByTestId('task-next-step');
  while (await next.isVisible()) await next.click();
  const done = page.getByTestId('task-complete');
  for (const i of [0, 1, 2]) {
    if (await done.isVisible()) break;
    await page.getByTestId(`task-option-${i}`).click();
  }
  await expect(done).toBeVisible();
}

/**
 * Uygulama içi gezinme (SPA). Tam sayfa yüklemesi (page.goto) yarım kalan IndexedDB yazımını
 * iptal edebilir; bir eylemden hemen sonra sayfa değiştirirken bunu kullan.
 */
export async function gotoInApp(page: Page, navTestId: string, path: string): Promise<void> {
  const link = page.getByTestId(navTestId);
  if (await link.isVisible()) await link.click();
  else await page.goto(path);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
}

/** Ayarlar > Defteri Kaydet (QR) ile ILM1 kodunu okur. */
export async function exportCode(page: Page): Promise<string> {
  await gotoInApp(page, 'nav-settings', '/ayarlar');
  await page.getByTestId('settings-export-qr').click();
  const code = (await page.getByTestId('qr-code-text').textContent())?.trim() ?? '';
  expect(code).toMatch(/^ILM1:[0-9a-f]{8}\./);
  return code;
}

export const E2E_PIN = '2468';

/**
 * Öğretmen cihazına geçer (PIN kapısı): ilk seferde PIN belirler, sonra PIN girer; rolü seçer.
 * Kilit açık durumu sekme oturumunda (sessionStorage) kalır, sayfa yenilemesinden etkilenmez.
 */
export async function enterTeacherMode(page: Page, role: 'sender' | 'receiver'): Promise<void> {
  await page.goto('/ogretmen');
  const gate = page.getByTestId('teacher-gate');
  const roleButton = page.getByTestId(`teacher-role-${role}`);
  // Sayfa önce "Yükleniyor…" gösterebilir: kapı ya da panel görünene kadar bekle (yarış önlenir).
  await expect(gate.or(roleButton)).toBeVisible();
  if (await gate.isVisible()) {
    await page.getByTestId('teacher-pin-input').fill(E2E_PIN);
    const confirm = page.getByTestId('teacher-pin-confirm');
    if (await confirm.isVisible()) await confirm.fill(E2E_PIN);
    await page.getByTestId('teacher-pin-submit').click();
  }
  await roleButton.click();
}

/** Alan öğretmen olarak kodu yapıştırıp okur. */
export async function receive(page: Page, code: string): Promise<void> {
  await enterTeacherMode(page, 'receiver');
  await page.goto('/ogretmen/alan');
  await page.getByTestId('qr-import-tab-paste').click();
  await page.getByTestId('qr-import-paste').fill(code);
  await page.getByTestId('qr-import-submit').click();
}

/** Kodun gövdesinde tek karakter bozar (CRC yakalamalı). */
export function corrupt(code: string): string {
  const i = code.length - 5;
  return code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
}
