import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { verifyDefter } from '@ilmek/shared';
import { createRepo, useAppStore, type Repo } from '../../store';
import { fixtureDefter } from '../qr/testFixture';
import { unlockTeacher } from './unlock';
import { EditPage } from './EditPage';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

let repo: Repo;

async function boot(ai: boolean, defterOver = {}) {
  repo = createRepo(`edit-test-${Math.random()}`);
  await repo.saveActive(
    fixtureDefter({
      alias: 'GizliRumuz',
      note: 'ozel not',
      handoff: { lines: ['', ''], status: 'none', origin: 'template' },
      ...defterOver,
    }),
  );
  await repo.saveSettings({ consent: ai, aiEnabled: ai, role: 'sender' });
  unlockTeacher();
  useAppStore.getState().setRepo(repo);
  await useAppStore.getState().hydrate();
  render(
    <MemoryRouter>
      <EditPage />
    </MemoryRouter>,
  );
}

const status = async () => (await repo.getActive())!.handoff.status;

describe('EditPage', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch');
  });

  it('YZ kapalıyken şablon özet üretir, ağ isteği yapmaz, taslak olarak kaydeder', async () => {
    await boot(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Şablondan özet oluştur' }));
    expect(await screen.findByText(/Şablon taslağı, onay bekliyor/)).toBeTruthy();
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(await status()).toBe('draft');
    expect((screen.getByLabelText('1. satır') as HTMLTextAreaElement).value).not.toBe('');
  });

  it('onayla ve imzala: signed_valid olur, QR bölümü çıkar', async () => {
    await boot(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Şablondan özet oluştur' }));
    await screen.findByText(/Şablon taslağı/);
    fireEvent.click(screen.getByRole('button', { name: 'Onayla ve imzala' }));
    expect(await screen.findByText('✓ Öğretmen onaylı')).toBeTruthy();
    const d = (await repo.getActive())!;
    expect(d.handoff.status).toBe('approved');
    expect(await verifyDefter(d)).toBe('signed_valid');
    expect(await screen.findByText('Öğretmen onaylı, imza geçerli')).toBeTruthy();
  });

  it('YZ açıkken yalnızca izinli alanları gönderir (alias, not, id yok) ve YZ taslağı yazar', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(
        JSON.stringify({ lines: ['Güçlü yön özeti.', 'Öğrenme ipucu.'], mode: 'live' }),
        {
          status: 200,
        },
      ),
    );
    await boot(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Özet taslağı oluştur' }));
    expect(await screen.findByText(/YZ taslağı, onay bekliyor/)).toBeTruthy();
    const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/ai/handoff-summary');
    const body = String(init.body);
    expect(body).not.toContain('GizliRumuz');
    expect(body).not.toContain('ozel not');
    expect(body).not.toContain('fx0000000000aa');
    expect((await repo.getActive())!.handoff.origin).toBe('ai');
  });

  it('YZ hata verirse şablona düşer ve bunu söyler', async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error('ağ yok'));
    await boot(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Özet taslağı oluştur' }));
    expect(await screen.findByText(/Şablon özet kullanıldı/)).toBeTruthy();
    expect((await repo.getActive())!.handoff.origin).toBe('template');
  });

  it('boş satırla onay düğmesi kapalıdır', async () => {
    await boot(false);
    const btn = await screen.findByRole('button', { name: 'Onayla ve imzala' });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it('onaylı özeti düzenlemeden önce uyarı çıkar, onaylanınca taslağa döner', async () => {
    await boot(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Şablondan özet oluştur' }));
    await screen.findByText(/Şablon taslağı/);
    fireEvent.click(screen.getByRole('button', { name: 'Onayla ve imzala' }));
    await screen.findByText('✓ Öğretmen onaylı');
    fireEvent.change(screen.getByLabelText('1. satır'), { target: { value: 'Yeni satır.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Taslağı kaydet' }));
    expect(await screen.findByText('Onay kalkacak')).toBeTruthy();
    fireEvent.click(screen.getByTestId('confirm-dialog-ok'));
    await waitFor(async () => expect(await status()).toBe('draft'));
    expect((await repo.getActive())!.sig).toBeUndefined();
  });

  it('konu durumunu öğretmen düzeltir, etiket seçilir, not kaydedilir', async () => {
    await boot(false);
    fireEvent.change(await screen.findByLabelText('Konu k1 için durum'), {
      target: { value: 'mastered' },
    });
    await waitFor(async () =>
      expect((await repo.getActive())!.topics.find((t) => t.id === 'k1')!.source).toBe('teacher'),
    );
    fireEvent.click(screen.getByLabelText('Ek süre iyi gelir'));
    await waitFor(async () => expect((await repo.getActive())!.noteTags).toContain('ek_sure'));
    fireEvent.change(screen.getByLabelText('Öğretmen notu'), { target: { value: 'Yeni not' } });
    fireEvent.click(screen.getByRole('button', { name: 'Notu kaydet' }));
    await waitFor(async () => expect((await repo.getActive())!.note).toBe('Yeni not'));
  });
});
