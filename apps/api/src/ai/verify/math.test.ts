import { describe, expect, it } from 'vitest';
import { evaluate, findWrongEquation, parseQuantity } from './math.js';

const calc = (s: string) => {
  const v = evaluate(s);
  return v && (v.d === 1n ? `${v.n}` : `${v.n}/${v.d}`);
};

describe('evaluate', () => {
  it.each([
    ['2 + 3 * 4', '14'],
    ['(2 + 3) * 4', '20'],
    ['3/4 - 1/4', '1/2'],
    ['0.1 + 0.2', '3/10'],
    ['7 - -2', '9'],
    ['-2^2', '-4'],
    ['2^-3', '1/8'],
    ['max(45, 54, 39)', '54'],
    ['ebob(12, 18)', '6'],
    ['ekok(4, 6)', '12'],
    ['kok(144)', '12'],
    ['mod(17, 5)', '2'],
    ['basamak(345, 10)', '4'],
    ['yuvarla(45, 10)', '50'],
    ['yuvarla(149, 100)', '100'],
    ['12 ÷ 4 × 3', '9'],
    ['10 - 3 - 2', '5'],
  ])('%s = %s', (src, out) => expect(calc(src)).toBe(out));

  it.each([
    '',
    '1/0',
    '2 +',
    '(1',
    'kok(2)',
    '9^999',
    'constructor(1)',
    'process.exit(1)',
    '3 = 3',
    '2a',
    'mod(5, 0)',
    'basamak(345, 20)',
  ])('geçersiz: %s', (src) => expect(evaluate(src)).toBeNull());
});

describe('parseQuantity', () => {
  it.each([
    ['12 cm', 12n, 1n, 'cm'],
    ['%25', 25n, 1n, '%'],
    ['1 1/2', 3n, 2n, ''],
    ['-3', -3n, 1n, ''],
    ['1.250', 1250n, 1n, ''],
    ['3,5', 7n, 2n, ''],
    ['3/6', 1n, 2n, ''],
    ['1.250.000 TL', 1250000n, 1n, 'tl'],
  ])('%s', (text, n, d, unit) => expect(parseQuantity(text)).toEqual({ value: { n, d }, unit }));
  it.each(['kare', '3 ve 4', 'x = 5', '12 kırmızı top'])('sayı değil: %s', (t) =>
    expect(parseQuantity(t)).toBeNull(),
  );
});

describe('findWrongEquation', () => {
  it.each([
    '3 + 4 = 8',
    'Önce topla: 12 + 5 = 18 olur.',
    '1) 3 + 4 = 7\n2) 7 + 1 = 9',
    '3/4 - 1/4 = 1/4',
    '3,5 + 1,5 = 6',
    '6 × 7 = 41',
    '2 + 3 = 5 = 6',
    '2 × 3 = 7 elma',
    '3 x 4 = 13',
  ])('yakalar: %s', (t) => expect(findWrongEquation(t)).not.toBeNull());
  it.each([
    '3 + 4 = 7',
    '1) 3 + 4 = 7. 2) 7 + 1 = 8.',
    '1. 3 + 4 = 7',
    'a + 3 = 5',
    '3a + 4 = 10',
    '2 + 3 = a + 1',
    '2 + □ = 5',
    '7 ÷ 2 = 3 kalan 1',
    '34 = 3 onluk + 4 birlik',
    '12 = 1 düzine',
    '1 m = 100 cm',
    '%20 = 1/5',
    '3/4 = 6/8',
    '1.250 + 250 = 1.500',
    '3 + 5 = ?',
    'Sonuç: 3 + 4 = 7',
    '2 × 3 = 6 elma',
    '5 cm + 3 cm = 8 cm',
    '10 = 2 × 5',
    '2x = 6',
    '12 = 3x',
    '●● + ● = ●●●',
    '3 + 4 = 7, 7 + 2 = 9',
    '3² = 9',
    '(2 + 3) × 4 = 20',
  ])('doğruyu veya hesaplanamayanı elemez: %s', (t) => expect(findWrongEquation(t)).toBeNull());
});
