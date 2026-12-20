import { describe, expect, it } from 'vitest';
import { computeScrollProgress, stageForProgress } from './useScrollProgress';
import { ILMEK_YOLU_SCROLL } from './motionConfig';

const opts = { startViewportRatio: 0.85, endViewportRatio: 0.85 };

describe('computeScrollProgress', () => {
  it('bölüm ekranın altındayken 0, tamamen geçilince 1 verir', () => {
    expect(computeScrollProgress({ top: 2000, height: 600 }, 800, opts)).toBe(0);
    expect(computeScrollProgress({ top: -2000, height: 600 }, 800, opts)).toBe(1);
  });

  it('gerçek konuma göre orantılı ve geri sarılabilir ilerler', () => {
    // başlangıç çizgisi 680px; bölümün üstü 380px'te → 300/600 = 0.5
    const half = computeScrollProgress({ top: 380, height: 600 }, 800, opts);
    expect(half).toBeCloseTo(0.5, 5);
    const back = computeScrollProgress({ top: 530, height: 600 }, 800, opts);
    expect(back).toBeCloseTo(0.25, 5);
    expect(back).toBeLessThan(half);
  });

  it('yüksekliği sıfır olan bölümde bölmede patlamaz', () => {
    expect(computeScrollProgress({ top: 100, height: 0 }, 800, opts)).toBe(1);
    expect(computeScrollProgress({ top: 900, height: 0 }, 800, opts)).toBe(0);
  });
});

describe('stageForProgress', () => {
  const t = ILMEK_YOLU_SCROLL.stopThresholds;
  it('üç durağı eşiklere göre açar', () => {
    expect(stageForProgress(0, t)).toBe(0);
    expect(stageForProgress(0.1, t)).toBe(1);
    expect(stageForProgress(0.5, t)).toBe(2);
    expect(stageForProgress(0.9, t)).toBe(3);
  });
});
