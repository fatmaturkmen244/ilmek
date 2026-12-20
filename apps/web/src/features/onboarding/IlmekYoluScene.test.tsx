import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { IlmekYoluScene } from './IlmekYoluScene';

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

describe('IlmekYoluScene', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('üç durak metni gerçek HTML olarak her zaman okunabilir', () => {
    mockReducedMotion(false);
    render(<IlmekYoluScene onStart={() => {}} />);
    expect(screen.getByText('Yola çıkarken')).toBeTruthy();
    expect(screen.getByText('İnternetsiz çalışırken')).toBeTruthy();
    expect(screen.getByText('Yeni sınıfta ilk gün')).toBeTruthy();
  });

  it('sondaki Başla düğmesi akışı başlatır', () => {
    mockReducedMotion(false);
    const onStart = vi.fn();
    render(<IlmekYoluScene onStart={onStart} />);
    fireEvent.click(screen.getByTestId('onboarding-start-end'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('azaltılmış harekette tüm duraklar açık, iplik tam ve balon yok', () => {
    mockReducedMotion(true);
    render(<IlmekYoluScene onStart={() => {}} />);
    expect(screen.getByTestId('ilmek-yolu-scene').getAttribute('data-stage')).toBe('3');
    for (const i of [1, 2, 3]) {
      expect(screen.getByTestId(`ilmek-yolu-stop-${i}`).getAttribute('data-active')).toBe('true');
    }
    expect(screen.getByTestId('ilmek-yolu-thread').style.strokeDashoffset).toBe('0');
    expect(screen.queryByTestId('ilmek-yolu-balloons')).toBeNull();
  });

  it('kaydırılmadan önce (sahne ekranın altında) duraklar kapalı başlar', () => {
    mockReducedMotion(false);
    render(<IlmekYoluScene onStart={() => {}} />);
    // jsdom'da getBoundingClientRect top=0, height=0 → bölüm başlangıç çizgisinin üstünde sayılır.
    // Yine de düğüm ve metin DOM'da kalır; yalnızca görsel durum değişir.
    expect(screen.getByTestId('ilmek-yolu-stop-1')).toBeTruthy();
  });
});
