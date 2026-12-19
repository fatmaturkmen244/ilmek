import type { ItemVerification, Subject } from '@ilmek/shared';
import { z } from 'zod';
import { findWrongDrawing } from './drawing.js';
import { evaluate, findWrongEquation, parseQuantity, sameValue } from './math.js';
import { isReadable, sentenceCount } from './readability.js';
import { findUnsafe } from './safety-rules.js';

export type RejectReason =
  | 'missing'
  | 'schema'
  | 'options'
  | 'recompute'
  | 'equation'
  | 'passage'
  | 'safety_rule'
  | 'readability'
  | 'format'
  | 'wrong_drawing'
  | 'unsolved_example'
  | 'answer_shown'
  | 'duplicate'
  | 'solver'
  | 'solver_ambiguous'
  | 'solver_passage'
  | 'review'
  | 'wrong_content';

export type CheckName = ItemVerification['checks'][number];

/** LLM'den beklenen soru biçimi. `calc` yalnızca sunucu içi denetim içindir, istemciye gitmez. */
export const rawQuestion = z.object({
  stem: z.string().trim().min(5).max(300),
  options: z.tuple([
    z.string().trim().min(1).max(90),
    z.string().trim().min(1).max(90),
    z.string().trim().min(1).max(90),
  ]),
  correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  explainShort: z.string().trim().min(3).max(200),
  calc: z.string().trim().max(160).nullish(),
});
export type RawQuestion = z.infer<typeof rawQuestion>;

export const normalizeText = (s: string) =>
  s
    .normalize('NFKC')
    .toLocaleLowerCase('tr-TR')
    .replace(/[\s.!?]+/g, ' ')
    .trim();

const META_OPTION = /hepsi|hiçbiri|yukarıdaki|aşağıdaki/u;
const OPTION_LETTER =
  /(?<!\p{L})[abc]\s*(?:şıkkı|seçeneği)|(?:birinci|ikinci|üçüncü|ilk|son) (?:şık|seçenek)/u;

/** Rakam, sayı sözcüğü, Romen rakamı veya sayılacak şekil: hesapla denetlenebilir bir soru. */
const QUANTITY =
  /\d|\p{Extended_Pictographic}|[\u25A0-\u25FF\u2B00-\u2BFF]|(?<!\p{L})[IVXLCDM]+(?!\p{L})|(?<!\p{L})(?:iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz|bin|yarım|yarısı|çeyrek|düzine|deste)(?!\p{L})/u;

/** Madde 2, 4 ve 6: anahtar doğruluğu ve biçim. Geçerse uygulanan denetimlerin listesi döner. */
export function checkQuestion(
  q: RawQuestion,
  ctx: { subject: Subject; grade: number; passages: string[] },
): { ok: true; checks: CheckName[] } | { ok: false; reason: RejectReason } {
  const fail = (reason: RejectReason) => ({ ok: false as const, reason });
  const checks: CheckName[] = ['schema'];

  if (new Set(q.options.map(normalizeText)).size !== 3) return fail('options');
  if (q.options.some((o) => META_OPTION.test(normalizeText(o)))) return fail('options');
  // Seçenek sırası sonradan karıştırılır; harfle veya sırayla anılan seçenek yanlış yeri gösterir.
  if (OPTION_LETTER.test(`${q.stem} ${q.explainShort}`.toLocaleLowerCase('tr-TR')))
    return fail('options');

  if (ctx.subject === 'matematik') {
    const parsed = q.options.map(parseQuantity);
    const [a, b, c] = parsed;
    // "Karenin kaç kenarı var?" gibi içinde hiç nicelik geçmeyen bilgi sorusunda hesaplanacak işlem yoktur;
    // bunu çözücü denetler ve öğe 'recompute' işareti taşımaz.
    const factual = !QUANTITY.test([q.stem, ...ctx.passages].join(' '));
    if (a && b && c && !factual) {
      // Seçenekler ve soru sayısalsa hesap zorunludur: "calc yazmadım" diyerek denetimden kaçılamaz.
      // Model bazen "9 + 6 = 15" yazar; hesap yalnızca sol taraftan yapılır, yazdığı sonuca güvenilmez.
      const calc = q.calc?.split('=')[0]!.trim() ?? '';
      const expected = calc ? evaluate(calc) : null;
      if (!expected || !/[-+*/^(]/.test(calc.replace(/^-/, ''))) return fail('recompute');
      const stemNumbers = [...q.stem.concat(' ', ...ctx.passages).matchAll(/\d+/g)].map(
        (m) => m[0],
      );
      const used = [...calc.matchAll(/\d+/g)].map((m) => m[0]);
      if (stemNumbers.length > 0 && !used.some((n) => stemNumbers.includes(n)))
        return fail('recompute');
      const matches = parsed.map((p) => sameValue(p!.value, expected));
      // Eşdeğer ikinci seçenek (1/2 ile 2/4) iki doğru cevap demektir.
      if (!matches[q.correctIndex] || matches.filter(Boolean).length !== 1)
        return fail('recompute');
      checks.push('recompute');
    }
    // Sayı olmayan seçenekte (ör. "VII") calc yok sayılır: denetlenmiş gibi işaretlenmez, çözücüye kalır.
    if (findWrongEquation(q.explainShort)) return fail('equation');
    if (findWrongDrawing(`${q.stem}\n${q.explainShort}`)) return fail('wrong_drawing');
  } else if (ctx.passages.length === 0) {
    return fail('passage');
  }

  if (!isReadable(q.stem, 'stem', ctx.grade) || !isReadable(q.explainShort, 'stem', ctx.grade))
    return fail('readability');
  if (sentenceCount(q.explainShort) !== 1) return fail('readability');
  if (ctx.passages.some((p) => !isReadable(p, 'passage', ctx.grade))) return fail('readability');
  if ([q.stem, q.explainShort, ...q.options, ...ctx.passages].some(findUnsafe))
    return fail('safety_rule');
  return { ok: true, checks };
}

/** Modeller doğru cevabı sık sık aynı sıraya koyar; sıra kimliğe göre belirlenimci biçimde karıştırılır. */
export function shuffleOptions<Q extends Pick<RawQuestion, 'options' | 'correctIndex'>>(
  q: Q,
  seed: string,
): Q {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  const ORDERS = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ] as const;
  const order = ORDERS[h % 6]!;
  return {
    ...q,
    options: [q.options[order[0]], q.options[order[1]], q.options[order[2]]],
    correctIndex: order.findIndex((i) => i === q.correctIndex) as 0 | 1 | 2,
  };
}
