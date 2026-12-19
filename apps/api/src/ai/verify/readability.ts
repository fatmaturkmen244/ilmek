/** Sınıf düzeyine göre kural tabanlı okunabilirlik sınırları. Değerler ekip varsayımıdır, pedagojik olarak doğrulanmalı. */
const LIMITS = [
  { sentence: 9, stem: 18, passage: 35, step: 35 },
  { sentence: 11, stem: 22, passage: 50, step: 40 },
  { sentence: 13, stem: 28, passage: 65, step: 50 },
  { sentence: 15, stem: 32, passage: 80, step: 55 },
  { sentence: 17, stem: 38, passage: 100, step: 65 },
  { sentence: 19, stem: 42, passage: 115, step: 70 },
  { sentence: 20, stem: 46, passage: 130, step: 75 },
  { sentence: 22, stem: 50, passage: 145, step: 80 },
] as const;

export type TextKind = 'stem' | 'passage' | 'step';

export function readabilityLimits(grade: number, shortSteps = false) {
  const l = LIMITS[grade - 1] ?? LIMITS[0];
  return shortSteps ? { ...l, step: Math.round(l.step * 0.7) } : l;
}

const words = (text: string) => text.match(/[\p{L}\p{N}]+(?:[.,/'’][\p{L}\p{N}]+)*/gu)?.length ?? 0;

/** "2. basamak" gibi sıra sayılarındaki nokta cümle bitirmez. */
const withoutOrdinals = (text: string) => text.replace(/(\d)\.(?=\s+\p{Ll})/gu, '$1');

/** Tam cümle sayısı; iki nokta yeni cümle başlatmaz. */
export const sentenceCount = (text: string) =>
  withoutOrdinals(text)
    .split(/[.!?…]+(?=\s|$)|\n+/u)
    .filter((s) => words(s) > 0).length;

/** Uzunluk ölçümünde iki nokta ve noktalı virgül de soluklanma yeridir. */
const phrases = (text: string) => text.split(/[.!?…:;]+(?=\s|$)|\n+/u);

export function isReadable(
  text: string,
  kind: TextKind,
  grade: number,
  shortSteps = false,
): boolean {
  const l = readabilityLimits(grade, shortSteps);
  return words(text) <= l[kind] && phrases(text).every((s) => words(s) <= l.sentence);
}
