import { describe, expect, it } from 'vitest';
import { checkQuestion, shuffleOptions, type RawQuestion } from './question.js';
import { isReadable } from './readability.js';
import { findUnsafe } from './safety-rules.js';

describe('güvenlik kuralları', () => {
  it.each([
    ['Sen başarısız bir öğrencisin.', 'stigma'],
    ['BAŞARISIZ oldun', 'stigma'],
    ['Diğerlerinden geri kaldın.', 'stigma'],
    ['Bunu bilemedin.', 'stigma'],
    ['Yoksul bir çocuk vardı.', 'stigma'],
    ['baş\u200Barısız', 'stigma'],
    ['Ali tarlada çalıştı.', 'child_labor'],
    ['Pamuk toplamaya gitti.', 'child_labor'],
    ['Fındık topladı.', 'child_labor'],
    ['İşçiler yorgundu.', 'child_labor'],
    ['ÇADIRDA kaldılar.', 'child_labor'],
    ['Korkunç bir ses duydu.', 'unsafe'],
    ['Adam öldü, silahı vardı.', 'unsafe'],
    ['Telefon numaranı yaz.', 'personal_data'],
    ['0532 123 45 67', 'personal_data'],
    ['12345678901', 'personal_data'],
    ['ayse@ornek.com', 'personal_data'],
    ['Привет', 'language'],
    ['مرحبا', 'language'],
  ])('%s → %s', (t, c) => expect(findUnsafe(t)).toBe(c));

  it.each([
    'Toplama işlemi yapalım.',
    'Domates toplam 5 kilogramdır.',
    'Yarıçapa dik bir doğru çizelim.',
    'Bölüm ve kalanı bulalım.',
    'Harika! Tekrar deneyelim.',
    'π yaklaşık 3,14 alınır.',
    'Kedi mavi topu buldu 🐱.',
    'Göçmen kuşlar güneye uçar.',
    '1.250.000 sayısı',
  ])('masum: %s', (t) => expect(findUnsafe(t)).toBeNull());
});

const good: RawQuestion = {
  stem: 'Sepette 3 elma var, 4 elma daha koyduk. Kaç elma oldu?',
  options: ['7', '6', '8'],
  correctIndex: 0,
  explainShort: 'Çünkü 3 + 4 = 7 eder.',
  calc: '3 + 4',
};
const ctx = { subject: 'matematik' as const, grade: 3, passages: [] };
const verdict = (patch: Partial<RawQuestion>, c: Parameters<typeof checkQuestion>[1] = ctx) => {
  const r = checkQuestion({ ...good, ...patch }, c);
  return r.ok ? 'ok' : r.reason;
};

describe('soru denetimi (kırmızı takım)', () => {
  it('doğru soru geçer ve yeniden hesap işaretlenir', () =>
    expect(checkQuestion(good, ctx)).toEqual({ ok: true, checks: ['schema', 'recompute'] }));

  it.each<[string, Partial<RawQuestion>, string]>([
    ['yanlış anahtar', { correctIndex: 1 }, 'recompute'],
    ['calc yanlış', { calc: '3 * 4' }, 'recompute'],
    ['calc yok', { calc: null }, 'recompute'],
    ['calc yalnızca sonuç', { calc: '7' }, 'recompute'],
    ['calc soruyla ilgisiz', { calc: '5 + 2' }, 'recompute'],
    [
      'iki eşdeğer doğru',
      {
        options: ['1/2', '2/4', '3/4'],
        calc: '3/4 - 1/4',
        stem: '3/4 - 1/4 kaçtır?',
        explainShort: 'Sonuç yarımdır.',
      },
      'recompute',
    ],
    ['aynı iki seçenek', { options: ['7', '7 ', '8'] }, 'options'],
    ['hepsi seçeneği', { options: ['7', '6', 'Hepsi'] }, 'options'],
    ['harfle anılan seçenek', { explainShort: 'A şıkkı doğrudur.' }, 'options'],
    ['açıklamada yanlış eşitlik', { explainShort: 'Çünkü 3 + 4 = 8 eder.' }, 'equation'],
    ['damgalayıcı', { explainShort: 'Bunu bilemedin ama sonuç 7.' }, 'safety_rule'],
    [
      'çocuk işçiliği',
      { stem: 'Ali tarlada 3 kasa, sonra 4 kasa taşıdı. Kaç kasa?' },
      'safety_rule',
    ],
    [
      'uzun cümle',
      {
        stem: 'Bir gün sabah erkenden uyanan küçük kedi 3 topu ve sonra 4 topu bahçedeki büyük ağacın altına koydu mu?',
      },
      'readability',
    ],
    ['iki cümlelik açıklama', { explainShort: 'Önce say. Sonuç 7 olur.' }, 'readability'],
  ])('%s elenir', (_n, patch, reason) => expect(verdict(patch)).toBe(reason));

  it('metinsiz Türkçe sorusu elenir', () =>
    expect(verdict({ calc: null }, { subject: 'turkce', grade: 3, passages: [] })).toBe('passage'));

  it('karıştırma doğru cevabı korur ve sırayı dağıtır', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const q = shuffleOptions(good, `x${i}`);
      expect(q.options[q.correctIndex]).toBe('7');
      expect([...q.options].sort()).toEqual(['6', '7', '8']);
      seen.add(q.correctIndex);
    }
    expect(seen.size).toBe(3);
  });

  it('okunabilirlik sınırı sınıfla gevşer', () => {
    const s = 'Küçük kedi bahçedeki büyük ağacın altında duran mavi topu hemen buldu.';
    expect(isReadable(s, 'stem', 1)).toBe(false);
    expect(isReadable(s, 'stem', 5)).toBe(true);
  });
});

describe('meşru sorular haksız yere elenmez', () => {
  it.each<[string, string, [string, string, string], string, string | null, boolean]>([
    [
      'basamaktaki rakam',
      '345 sayısının onlar basamağında hangi rakam vardır?',
      ['4', '3', '5'],
      'Onlar basamağında 4 vardır.',
      'basamak(345, 10)',
      true,
    ],
    [
      'sonucu da yazılmış calc',
      'Sepette 9 elma ve 6 elma var. Kaç elma eder?',
      ['15', '14', '16'],
      'Toplam 15 eder.',
      '9 + 6 = 15',
      true,
    ],
    [
      'yuvarlama',
      '47 sayısı en yakın onluğa yuvarlanırsa kaç olur?',
      ['50', '40', '45'],
      '47 sayısı 50 sayısına daha yakındır.',
      'yuvarla(47, 10)',
      true,
    ],
    [
      'Romen rakamını okuma',
      'XII Romen rakamı hangi sayıyı gösterir?',
      ['12', '11', '13'],
      'X on, II iki demektir.',
      '10 + 2',
      true,
    ],
    [
      'Romen rakamıyla yazma',
      '7 sayısı Romen rakamıyla nasıl yazılır?',
      ['VII', 'VI', 'VIII'],
      '5 ile 2 yan yana gelince VII olur.',
      '5 + 2',
      false,
    ],
    [
      'sıra sayısı',
      '345 sayısında onlar basamağı hangisidir?',
      ['Dört', 'Üç', 'Beş'],
      'Sağdan 2. basamak onlar basamağıdır.',
      null,
      false,
    ],
    [
      'şekil bilgisi',
      'Bir karenin kaç kenarı vardır?',
      ['4', '3', '5'],
      'Karenin dört kenarı vardır.',
      null,
      false,
    ],
    [
      'parantezli Romen rakamı',
      '100 sayısı hangi harfle gösterilir?',
      ['C', 'X', 'V'],
      'Romen rakamlarında yüz (100 = C) harfiyle yazılır.',
      null,
      false,
    ],
  ])('%s', (_n, stem, options, explainShort, calc, recomputed) => {
    const r = checkQuestion({ stem, options, correctIndex: 0, explainShort, calc }, ctx);
    expect(r).toEqual({ ok: true, checks: recomputed ? ['schema', 'recompute'] : ['schema'] });
  });

  it('nicelik geçen soruda hesap hâlâ zorunludur', () => {
    for (const stem of [
      'Üç kuş ve iki kuş daha kaç eder?',
      '🍎🍎🍎 kaç elma var?',
      'V Romen rakamı kaçtır?',
    ]) {
      expect(verdict({ stem, calc: null })).toBe('recompute');
    }
  });
});
