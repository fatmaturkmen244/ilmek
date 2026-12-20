import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ILMEK_YOLU_SCROLL } from './motionConfig';

export interface ScrollProgressOptions {
  startViewportRatio: number;
  endViewportRatio: number;
  thresholds: readonly number[];
}

const DEFAULT_OPTIONS: ScrollProgressOptions = {
  startViewportRatio: ILMEK_YOLU_SCROLL.startViewportRatio,
  endViewportRatio: ILMEK_YOLU_SCROLL.endViewportRatio,
  thresholds: ILMEK_YOLU_SCROLL.stopThresholds,
};

/**
 * Bölümün ekrandaki gerçek konumundan 0..1 ilerleme hesaplar.
 * 0: bölümün üstü ekranın `startViewportRatio` hizasına henüz gelmedi.
 * 1: bölümün altı ekranın `endViewportRatio` hizasını geçti.
 */
export function computeScrollProgress(
  rect: { top: number; height: number },
  viewportHeight: number,
  options: Pick<ScrollProgressOptions, 'startViewportRatio' | 'endViewportRatio'> = DEFAULT_OPTIONS,
): number {
  const startLine = viewportHeight * options.startViewportRatio;
  const endLine = viewportHeight * options.endViewportRatio;
  const distance = rect.height + startLine - endLine;
  if (!Number.isFinite(distance) || distance <= 0) return rect.top <= startLine ? 1 : 0;
  const raw = (startLine - rect.top) / distance;
  return Math.min(1, Math.max(0, raw));
}

/** İlerlemenin geçtiği eşik sayısı (0 = hiçbir durak açılmadı). */
export function stageForProgress(progress: number, thresholds: readonly number[]): number {
  let stage = 0;
  for (const t of thresholds) {
    if (progress > t) stage += 1;
  }
  return stage;
}

/**
 * Kaydırma konumuna bağlı (ileri-geri sarılan) ilerleme.
 * - Her karede React yeniden çizilmez: ince ilerleme `onProgress` ile doğrudan DOM'a yazılır,
 *   yalnızca durak değişince `stage` state'i güncellenir.
 * - `disabled` (ör. azaltılmış hareket) iken ilerleme 1 ve tüm duraklar açık kabul edilir.
 */
export function useScrollProgress<T extends HTMLElement>(
  onProgress: (progress: number) => void,
  {
    disabled = false,
    options = DEFAULT_OPTIONS,
  }: { disabled?: boolean; options?: ScrollProgressOptions } = {},
): { ref: RefObject<T>; stage: number } {
  const ref = useRef<T>(null);
  const onProgressRef = useRef(onProgress);
  useLayoutEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);
  const [measuredStage, setStage] = useState(0);

  useEffect(() => {
    if (disabled) {
      onProgressRef.current(1);
      return undefined;
    }
    if (typeof window === 'undefined') return undefined;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const doc = document.documentElement;
      // Sayfanın sonuna gelindiyse sahne kısa kalsa da iplik tamamlansın.
      const atPageEnd =
        window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
      const progress = atPageEnd ? 1 : computeScrollProgress(rect, window.innerHeight, options);
      onProgressRef.current(progress);
      const next = stageForProgress(progress, options.thresholds);
      setStage((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(measure);
    };

    // Ortada yenilemede/geri dönüşte doğru konumdan başla.
    measure();
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
    };
  }, [disabled, options]);

  return { ref, stage: disabled ? options.thresholds.length : measuredStage };
}
