import { describe, expect, it } from 'vitest';
import { findWrongDrawing } from './drawing.js';

describe('findWrongDrawing', () => {
  it.each([
    'İki haneli sayı onluk ve birlikten oluşur; örneğin 34 → 🟦🟦 ●●.',
    '34 sayısını onluk 🟦, birlik ● ile göster: 🟦🟦 ●●.',
    'Kendi sayını yaz: 58 → 🟦🟦🟦 ●●●●.',
    '5 = 🍎🍎🍎🍎',
    'Toplam 3: ●●',
  ])('yakalar: %s', (t) => expect(findWrongDrawing(t)).not.toBeNull());

  it.each([
    '34 → 🟦🟦🟦 ●●●●',
    '12 → 🟦 ●●. 23 → 🟦🟦 ●●●.',
    '5 → 🍎🍎🍎🍎🍎',
    '3 = ●●●',
    '20 → 🟦🟦',
    '3 × 4 → 🍎🍎🍎',
    '3 × 4 = 12 elma olur. Sepetler 🟦🟦🟦',
    'Onluk 🟦, birlik ● olsun.',
    'Saat 5 🕔 olunca oyna.',
    '●● ve ● birlikte ●●● eder.',
  ])('doğru veya belirsiz çizimi elemez: %s', (t) => expect(findWrongDrawing(t)).toBeNull());
});
