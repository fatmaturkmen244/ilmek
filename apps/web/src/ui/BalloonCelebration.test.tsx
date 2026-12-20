import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BALLOON_COUNT, BalloonCelebration } from './BalloonCelebration';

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

describe('BalloonCelebration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('7-9 balon çizer; katman dekoratif ve tıklamayı geçirir', () => {
    render(<BalloonCelebration />);
    expect(BALLOON_COUNT).toBeGreaterThanOrEqual(7);
    expect(BALLOON_COUNT).toBeLessThanOrEqual(9);
    const layer = screen.getByTestId('balloon-layer');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.className).toContain('pointer-events-none');
    expect(screen.getByTestId('balloon-0').className).toContain('pointer-events-auto');
    expect(screen.getByTestId('balloon-counter').textContent).toBe('Balonlara dokun, patlat!');
  });

  it('balona dokununca patlar, yıldıza dönüşür ve sayaç artar', () => {
    render(<BalloonCelebration />);
    fireEvent.click(screen.getByTestId('balloon-2'));
    expect(screen.queryByTestId('balloon-2')).toBeNull();
    expect(screen.getByTestId('balloon-popped-2')).toBeTruthy();
    expect(screen.getByTestId('balloon-counter').textContent).toBe('1 balon patlattın!');

    fireEvent.click(screen.getByTestId('balloon-0'));
    fireEvent.click(screen.getByTestId('balloon-5'));
    expect(screen.getByTestId('balloon-counter').textContent).toBe('3 balon patlattın!');
  });

  it('"Tekrar uçur" balonları geri getirir ve sayacı sıfırlar', () => {
    render(<BalloonCelebration />);
    expect(screen.queryByTestId('balloon-relaunch')).toBeNull();
    fireEvent.click(screen.getByTestId('balloon-1'));
    fireEvent.click(screen.getByTestId('balloon-relaunch'));
    expect(screen.getByTestId('balloon-1')).toBeTruthy();
    expect(screen.getByTestId('balloon-counter').textContent).toBe('Balonlara dokun, patlat!');
  });

  it('kart içeriği üst katmanda kalır ve içindeki butonlar tıklanabilir', () => {
    const onClick = vi.fn();
    render(
      <BalloonCelebration>
        <button type="button" onClick={onClick}>
          Ana ekrana dön
        </button>
      </BalloonCelebration>,
    );
    const btn = screen.getByRole('button', { name: 'Ana ekrana dön' });
    expect(btn.parentElement?.className).toContain('z-10');
    expect(btn.parentElement?.className).toContain('[&_button]:pointer-events-auto');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('hareketi azalt açıkken sürekli animasyon yok ama balonlar yine patlatılabilir', () => {
    mockReducedMotion(true);
    const { container } = render(<BalloonCelebration />);
    expect(screen.getByTestId('balloon-layer').getAttribute('data-motion')).toBe('reduced');
    expect(container.querySelector('.ilmek-balloon-rise')).toBeNull();
    expect(container.querySelector('.ilmek-balloon-sway')).toBeNull();
    fireEvent.click(screen.getByTestId('balloon-3'));
    expect(screen.getByTestId('balloon-counter').textContent).toBe('1 balon patlattın!');
  });

  it('hareket serbestken balonlar süzülür', () => {
    mockReducedMotion(false);
    const { container } = render(<BalloonCelebration />);
    expect(screen.getByTestId('balloon-layer').getAttribute('data-motion')).toBe('full');
    expect(container.querySelectorAll('.ilmek-balloon-rise').length).toBe(BALLOON_COUNT);
  });
});
