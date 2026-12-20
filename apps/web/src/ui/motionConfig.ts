// İlmek hareket ayarları: süre, mesafe ve kaydırma eşikleri tek yerde.
// İnce ayar için yalnızca bu dosyadaki sayıları değiştirmek yeterli.

export const MOTION = {
  /** Kartların belirme/kaybolma süresi (ms). */
  enterMs: 420,
  /** Kartın belirirken aşağıdan kaydığı mesafe (px). */
  enterDistancePx: 14,
  /** İplik çizgisinin kaydırmayı takip ederken yumuşama süresi (ms). 0 = anında. */
  threadSmoothMs: 120,
  /** Durak 2'deki minik balon sayısı. */
  stopBalloonCount: 3,
  /** Minik balonların bir kez yükselme süresi (ms). */
  stopBalloonRiseMs: 5200,
} as const;

export const ILMEK_YOLU_SCROLL = {
  /**
   * Sahne üst kenarı ekranın bu oranına geldiğinde ilerleme 0 başlar
   * (0.85 = ekranın altından %15 yukarıda).
   */
  startViewportRatio: 0.85,
  /**
   * Sahne alt kenarı ekranın bu oranına geldiğinde ilerleme 1 olur (1 = ekranın en altı).
   */
  endViewportRatio: 1,
  /** Durak eşikleri: ilerleme bu değerleri geçince sıradaki durak açılır. */
  stopThresholds: [0, 0.33, 0.66] as const,
} as const;
