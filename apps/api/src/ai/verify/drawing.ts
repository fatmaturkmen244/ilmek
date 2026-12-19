/**
 * Sayı ile yanındaki şekil dizisinin tutarlılığı. Modeller sayı sayarken sık yanılır ("34 → 🟦🟦 ●●"),
 * denetçi model de kaçırabilir; bu yüzden şekiller kodla sayılır.
 */
const SHAPE = String.raw`(?:\p{Extended_Pictographic}|[\u{1F7E5}-\u{1F7EB}]|[\u25A0-\u25FF\u2B00-\u2BFF])\uFE0F?`;
const RUN = String.raw`${SHAPE}(?:\s*${SHAPE})*`;

const LABELED = new RegExp(String.raw`(?<![\d.,])(\d{1,3})\s*(?:→|=|:)\s*(${RUN})`, 'gu');
const ANY_RUN = new RegExp(RUN, 'gu');
const TEN_BLOCK = /[\u{1F7E5}-\u{1F7EB}■◼⬛]/gu;

function count(run: string): { total: number; tens: number } {
  return {
    total: run.match(new RegExp(SHAPE, 'gu'))?.length ?? 0,
    tens: run.match(TEN_BLOCK)?.length ?? 0,
  };
}

/** Ya her şekil bir birimdir ya da kareler onluk, diğerleri birliktir. */
function represents(run: string, n: number): boolean {
  const { total, tens } = count(run);
  return total === n || tens * 10 + (total - tens) === n;
}

const NUMBER_WORDS = ['bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'];

function numbersIn(text: string): number[] {
  const words = text.toLocaleLowerCase('tr-TR').match(/\p{L}+/gu) ?? [];
  return [
    ...(text.match(/\d+/g) ?? []).map(Number),
    ...words.map((w) => NUMBER_WORDS.indexOf(w) + 1).filter((n) => n > 0),
  ];
}

/** İlk tutarsız çizimi döndürür. Hangi sayıyı gösterdiği belli olmayan çizimler atlanır. */
export function findWrongDrawing(text: string): string | null {
  for (const m of text.matchAll(LABELED)) {
    const before = text.slice(0, m.index).trimEnd().slice(-1);
    if (/[-+×x*÷/−–]/.test(before)) continue; // "3 × 4 → ..." işlemin çizimidir
    if (!represents(m[2]!, Number(m[1]))) return m[0];
  }
  // Yan yana çizilen şekillerin toplamı, metinde geçen sayılardan en az birini göstermeli:
  // "3 × 4 = 12" yanında 9 çiçek hiçbir sayıya karşılık gelmez. Tek simge süs sayılır.
  const numbers = numbersIn(text);
  if (numbers.length === 0) return null;
  for (const [run] of text.matchAll(ANY_RUN)) {
    if (count(run).total >= 2 && !numbers.some((n) => represents(run, n))) return run;
  }
  return null;
}
