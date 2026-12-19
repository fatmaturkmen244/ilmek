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

/** İlk tutarsız çizimi döndürür. Hangi sayıyı gösterdiği belli olmayan çizimler atlanır. */
export function findWrongDrawing(text: string): string | null {
  for (const m of text.matchAll(LABELED)) {
    const before = text.slice(0, m.index).trimEnd().slice(-1);
    if (/[-+×x*÷/−–]/.test(before)) continue; // "3 × 4 → ..." işlemin çizimidir
    if (!represents(m[2]!, Number(m[1]))) return m[0];
  }
  // "34 sayısını onluk 🟦, birlik ● ile göster: 🟦🟦 ●●"
  for (const sentence of text.split(/[.!?](?=\s|$)|\n/)) {
    if (!/onluk/i.test(sentence) || !/birlik/i.test(sentence)) continue;
    const numbers = new Set(sentence.match(/\d+/g) ?? []);
    const [only] = numbers;
    if (numbers.size !== 1 || Number(only) < 10) continue;
    for (const [run] of sentence.matchAll(ANY_RUN)) {
      const { total, tens } = count(run);
      if (tens > 0 && total > tens && !represents(run, Number(only))) return run;
    }
  }
  return null;
}
