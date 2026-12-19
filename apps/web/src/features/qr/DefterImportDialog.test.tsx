import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { applyTaskResult, decodeDefter, bump } from '@ilmek/shared';
import { DefterImportDialog } from './DefterImportDialog';
import { DECODE_ERROR_TEXT } from './labels';
import { codeOf, fixtureDefter, signedDefter, T0 } from './testFixture';

afterEach(cleanup);

function paste(text: string) {
  fireEvent.change(screen.getByLabelText('Kodu buraya yapıştırın'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Defteri oku' }));
}

describe('DefterImportDialog (kod yapıştır)', () => {
  it('geçerli imzalı kodu okur ve durumu bildirir, ağ isteği yapmaz', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onImported = vi.fn();
    render(<DefterImportDialog onImported={onImported} />);
    const d = await signedDefter();
    paste(await codeOf(d));
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1));
    const [got, status, info] = onImported.mock.calls[0] as [
      typeof d,
      string,
      { hasPostSignProgress: boolean },
    ];
    expect(got.id).toBe(d.id);
    expect(status).toBe('signed_valid');
    expect(info.hasPostSignProgress).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('imzadan sonra ilerleme işlendiyse bunu bildirir', async () => {
    const onImported = vi.fn();
    render(<DefterImportDialog onImported={onImported} />);
    // İmzadan sonra gerçek öğrenci aktivitesi (görev) + bump; boş bump artık ilerleme sayılmaz
    const d = bump(applyTaskResult(await signedDefter(), 'g1', 'k1', 'ok', T0 + 500), T0 + 500);
    paste(await codeOf(d));
    await waitFor(() => expect(onImported).toHaveBeenCalled());
    expect(onImported.mock.calls[0]?.[1]).toBe('signed_valid');
    expect(onImported.mock.calls[0]?.[2]).toEqual({ hasPostSignProgress: true });
  });

  it('onaysız taslağı draft_unapproved olarak verir', async () => {
    const onImported = vi.fn();
    render(<DefterImportDialog onImported={onImported} />);
    paste(await codeOf(fixtureDefter()));
    await waitFor(() => expect(onImported).toHaveBeenCalled());
    expect(onImported.mock.calls[0]?.[1]).toBe('draft_unapproved');
  });

  it('yanlış önek için anlaşılır hata verir ve içe aktarmaz', async () => {
    const onImported = vi.fn();
    render(<DefterImportDialog onImported={onImported} />);
    paste('merhaba');
    expect((await screen.findByRole('alert')).textContent).toBe(DECODE_ERROR_TEXT.BAD_PREFIX);
    expect(onImported).not.toHaveBeenCalled();
  });

  it('bozulmuş koda checksum hatası verir', async () => {
    const onImported = vi.fn();
    render(<DefterImportDialog onImported={onImported} />);
    const code = await codeOf(fixtureDefter());
    const i = code.length - 5;
    const bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
    expect((await decodeDefter(bad)).ok).toBe(false);
    paste(bad);
    const alert = await screen.findByRole('alert');
    expect([DECODE_ERROR_TEXT.BAD_CHECKSUM, DECODE_ERROR_TEXT.BAD_FORMAT]).toContain(
      alert.textContent,
    );
    expect(onImported).not.toHaveBeenCalled();
  });

  it('boşken okuma düğmesi kapalıdır', () => {
    render(<DefterImportDialog onImported={() => undefined} />);
    expect(
      (screen.getByRole('button', { name: 'Defteri oku' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('güvenli olmayan bağlamda kamera mesajı verir', () => {
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true });
    render(<DefterImportDialog onImported={() => undefined} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Kamera' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kamerayı aç' }));
    return screen.findByText(/güvenli bağlantıda/);
  });
});
