import { describe, expect, it } from 'vitest';
import { hasUnsolvedExample, showsAnswer } from './task-pack.js';

const example = (text: string) => [{ kind: 'example' as const, text }];

describe('görev anlatım kalitesi', () => {
  it.each(['12 + 23 = ?  ●●●○', '4 × 6 = ?', '3 + 4 =', '5 + 2 = □'])('çözülmemiş örnek: %s', (t) =>
    expect(hasUnsolvedExample(example(t))).toBe(true),
  );

  it('çözülmüş örnek ve soru soran alıştırma geçer', () => {
    expect(hasUnsolvedExample(example('12 + 23: 2 + 3 = 5, 10 + 20 = 30. Toplam 35.'))).toBe(false);
    expect(hasUnsolvedExample([{ kind: 'practice', text: '14 + 21 = ?' }])).toBe(false);
  });

  const check = { stem: '3 ile 4’ün çarpımı kaçtır?', options: ['12', '7', '9'], correctIndex: 0 };
  it('kontrol sorusu örneğin aynısıysa yakalar, farklı sayılarda geçer', () => {
    expect(showsAnswer([{ text: '3 ile 4 çarpınca: 3+3+3+3=12.' }], check)).toBe(true);
    expect(showsAnswer([{ text: '2 ile 5 çarpınca: 2+2+2+2+2=10.' }], check)).toBe(false);
    expect(showsAnswer([{ text: 'Önce 3 ile 4 sayısını yaz.' }], check)).toBe(false);
  });
});
