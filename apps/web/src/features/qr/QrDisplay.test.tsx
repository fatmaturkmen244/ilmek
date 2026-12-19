import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QrDisplay } from './QrDisplay';
import { fixtureDefter } from './testFixture';

afterEach(cleanup);

describe('QrDisplay', () => {
  it('QR görselini üretir ve uzunluğu gösterir', async () => {
    render(<QrDisplay defter={fixtureDefter()} />);
    const img = (await screen.findByAltText('Yol Defteri QR kodu')) as HTMLImageElement;
    expect(img.src.startsWith('data:image/png')).toBe(true);
    expect(screen.getByText(/Kod uzunluğu: \d+ karakter/)).toBeTruthy();
  });

  it('ekrandaki QR 240 piksel (h-60) gösterilir; tam ekranda büyür', async () => {
    render(<QrDisplay defter={fixtureDefter()} />);
    const img = await screen.findByTestId('qr-image');
    expect(img.className).toContain('h-60 w-60');
    expect(img.className).not.toContain('h-72');
    fireEvent.click(screen.getByTestId('qr-fullscreen'));
    expect(img.className).toContain('h-screen w-screen');
  });

  it('kodu panoya kopyalar (ILM1 önekli)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<QrDisplay defter={fixtureDefter()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Kodu kopyala' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect((writeText.mock.calls[0]?.[0] as string).startsWith('ILM1:')).toBe(true);
    expect(await screen.findByText('Kopyalandı ✓')).toBeTruthy();
  });

  it('not yoksa not seçeneğini göstermez', () => {
    render(<QrDisplay defter={fixtureDefter()} />);
    expect(screen.queryByLabelText('Öğretmen notunu QR koduna ekle')).toBeNull();
  });

  it('not varsa varsayılan kapalıdır; açınca uyarı çıkar', () => {
    render(<QrDisplay defter={fixtureDefter({ note: 'Sabah daha dikkatli.' })} />);
    const box = screen.getByLabelText('Öğretmen notunu QR koduna ekle') as HTMLInputElement;
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(screen.getByText(/Kimlik veya aile bilgisi/)).toBeTruthy();
  });

  it('baskı kartında gerçek ad yok, yalnızca sınıf ve özet satırları var', () => {
    const { container } = render(<QrDisplay defter={fixtureDefter({ alias: 'GizliRumuz' })} />);
    const card = container.querySelector('.print-card');
    expect(card?.textContent).toContain('Yol Defteri');
    expect(card?.textContent).toContain('Toplamada güçlü.');
    expect(card?.textContent).not.toContain('GizliRumuz');
  });

  it('özet yokken kartta "Devir özeti yok" yazar', () => {
    const { container } = render(
      <QrDisplay
        defter={fixtureDefter({
          handoff: { lines: ['', ''], status: 'none', origin: 'template' },
        })}
      />,
    );
    expect(container.querySelector('.print-card')?.textContent).toContain('Devir özeti yok.');
  });
});
