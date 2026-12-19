/** Kesin (kayan noktasız) aritmetik: LLM'in matematik anahtarı burada yeniden hesaplanır. */

export interface Rational {
  n: bigint;
  d: bigint; // her zaman > 0, sadeleşmiş
}

type Locale = 'calc' | 'tr';

const abs = (x: bigint) => (x < 0n ? -x : x);
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? abs(a) : gcd(b, a % b));

function rat(n: bigint, d = 1n): Rational {
  if (d === 0n) throw new Error('sıfıra bölme');
  const g = gcd(n, d) || 1n;
  const s = d < 0n ? -1n : 1n;
  return { n: (s * n) / g, d: (s * d) / g };
}

export const sameValue = (a: Rational, b: Rational) => a.n === b.n && a.d === b.d;

const add = (a: Rational, b: Rational) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const neg = (a: Rational) => rat(-a.n, a.d);
const mul = (a: Rational, b: Rational) => rat(a.n * b.n, a.d * b.d);
const div = (a: Rational, b: Rational) => rat(a.n * b.d, a.d * b.n);
const less = (a: Rational, b: Rational) => a.n * b.d < b.n * a.d;

function pow(a: Rational, b: Rational): Rational {
  if (b.d !== 1n || abs(b.n) > 20n) throw new Error('desteklenmeyen üs');
  const e = abs(b.n);
  return b.n < 0n ? rat(a.d ** e, a.n ** e) : rat(a.n ** e, a.d ** e);
}

function isqrt(x: bigint): bigint {
  if (x < 0n) throw new Error('negatif kök');
  const r = BigInt(Math.round(Math.sqrt(Number(x))));
  if (r * r !== x) throw new Error('tam kare değil');
  return r;
}

function int(a: Rational): bigint {
  if (a.d !== 1n) throw new Error('tam sayı bekleniyor');
  return a.n;
}

const FUNCS: Record<string, (args: Rational[]) => Rational> = {
  max: (a) => a.reduce((x, y) => (less(x, y) ? y : x)),
  min: (a) => a.reduce((x, y) => (less(y, x) ? y : x)),
  ebob: (a) => rat(a.map(int).reduce(gcd)),
  ekok: (a) => rat(a.map(int).reduce((x, y) => abs(x * y) / gcd(x, y))),
  kok: ([x]) => {
    if (!x) throw new Error('eksik değer');
    return rat(isqrt(x.n), isqrt(x.d));
  },
  /** basamak(345, 10): onlar basamağındaki rakam */
  basamak: ([x, place]) => {
    if (!x || !place) throw new Error('eksik değer');
    const p = int(place);
    if (!/^10*$/.test(String(p))) throw new Error('geçersiz basamak');
    return rat((abs(int(x)) / p) % 10n);
  },
  /** yuvarla(47, 10): en yakın onluk */
  yuvarla: ([x, unit]) => {
    if (!x || !unit || int(unit) <= 0n || int(x) < 0n) throw new Error('eksik değer');
    const u = int(unit);
    return rat(((int(x) + u / 2n) / u) * u);
  },
  mod: ([x, y]) => {
    if (!x || !y || int(y) === 0n) throw new Error('eksik değer');
    return rat(((int(x) % int(y)) + int(y)) % int(y));
  },
};

/** "1.250" Türkçe metinde bin iki yüz elli, "3,5" üç buçuktur. `calc` ifadesinde nokta ondalıktır. */
function parseNumber(raw: string, locale: Locale): Rational {
  let s = raw;
  if (locale === 'tr') {
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replaceAll('.', '');
    s = s.replace(',', '.');
  }
  const m = /^(\d{1,15})(?:\.(\d{1,10}))?$/.exec(s);
  if (!m) throw new Error('sayı değil');
  const frac = m[2] ?? '';
  return rat(BigInt(m[1]! + frac), 10n ** BigInt(frac.length));
}

const NORMALIZE: [RegExp, string][] = [
  [/[−–—]/g, '-'],
  [/[×·∙]/g, '*'],
  [/[÷:]/g, '/'],
];

/** Hesaplanamayan her şey `null` döner; `eval` kullanılmaz. */
export function evaluate(input: string, locale: Locale = 'calc'): Rational | null {
  if (input.length > 160) return null;
  let src = input;
  for (const [re, to] of NORMALIZE) src = src.replace(re, to);
  src = src.replace(/(\d|\))\s*x\s*(?=[\d(])/g, '$1*');
  const numberRe = locale === 'tr' ? /^\d+(?:[.,]\d+)*/ : /^\d+(?:\.\d+)?/;

  const tokens: (string | Rational)[] = [];
  try {
    for (let rest = src.trim(); rest; rest = rest.trimStart()) {
      const num = numberRe.exec(rest)?.[0];
      const tok = num ?? /^(?:[a-z]+|[-+*/^(),])/.exec(rest)?.[0];
      if (!tok) return null;
      tokens.push(num ? parseNumber(num, locale) : tok);
      rest = rest.slice(tok.length);
    }

    let i = 0;
    const eat = (t: string) => tokens[i] === t && (i++, true);
    const expr = (): Rational => {
      let v = term();
      for (;;) {
        if (eat('+')) v = add(v, term());
        else if (eat('-')) v = add(v, neg(term()));
        else return v;
      }
    };
    const term = (): Rational => {
      let v = unary();
      for (;;) {
        if (eat('*')) v = mul(v, unary());
        else if (eat('/')) v = div(v, unary());
        else return v;
      }
    };
    const unary = (): Rational => {
      if (eat('-')) return neg(unary());
      const base = primary();
      return eat('^') ? pow(base, unary()) : base;
    };
    const primary = (): Rational => {
      const t = tokens[i++];
      if (t === undefined) throw new Error('eksik ifade');
      if (typeof t !== 'string') return t;
      if (t === '(') {
        const v = expr();
        if (!eat(')')) throw new Error('parantez');
        return v;
      }
      const fn = Object.hasOwn(FUNCS, t) ? FUNCS[t] : undefined;
      if (!fn || !eat('(')) throw new Error('bilinmeyen simge');
      const args = [expr()];
      while (eat(',')) args.push(expr());
      if (!eat(')')) throw new Error('parantez');
      return fn(args);
    };
    const value = expr();
    return i === tokens.length ? value : null;
  } catch {
    return null;
  }
}

/** "12 cm", "%25", "1 1/2", "-3", "1.250 TL" gibi seçenekleri sayıya çevirir. */
export function parseQuantity(text: string): { value: Rational; unit: string } | null {
  const s = text.trim().replace(/[−–—]/g, '-');
  const m = /^(%?)\s*(-?)\s*(\d[\d.,]*(?:\s+\d+\/\d+|\s*\/\s*\d+)?)\s*(%|[\p{L}²³°]+\.?)?$/u.exec(
    s,
  );
  if (!m) return null;
  const mixed = /^(\S+)\s+(\d+\/\d+)$/.exec(m[3]!);
  const value = evaluate(mixed ? `${mixed[1]} + ${mixed[2]}` : m[3]!, 'tr');
  if (!value) return null;
  return {
    value: m[2] ? neg(value) : value,
    unit: m[1] || (m[4] ?? '').toLocaleLowerCase('tr-TR'),
  };
}

const ARITH = '[\\d.,+\\-−–*×x·÷:/()\\s]';
const LEFT = new RegExp(`(${ARITH}*)$`);
const RIGHT = new RegExp(`^(${ARITH}*)`);

/**
 * Anlatımdaki "a + b = c" eşitliklerini denetler ve yanlış olan ilkini döndürür.
 * Değişken veya birim içeren, hesaplanamayan eşitlikler atlanır (bunlara inceleyici model bakar).
 */
export function findWrongEquation(text: string): string | null {
  for (const part of text.split(/[!?;\n→]|[.,](?=\s|$)/)) {
    const sides = part.split('=');
    for (let i = 0; i + 1 < sides.length; i++) {
      const leftRaw = sides[i]!;
      const rightRaw = sides[i + 1]!;
      const left = LEFT.exec(leftRaw)![1]!;
      const before = leftRaw
        .slice(0, leftRaw.length - left.length)
        .trimEnd()
        .slice(-1);
      const leftExpr = left
        .trim()
        .replace(/^:\s*/, '')
        .replace(/^\d+\)\s*(?=[\d(])/, '');
      const right = RIGHT.exec(rightRaw)![1]!;
      const after = rightRaw.slice(right.length).trimStart();
      if (before === '%' || (/^[-+*×x·÷/:−–]/.test(leftExpr) && before !== '')) continue;
      if (
        /^[%²³√]/.test(after) ||
        /^(?:kalan|tane|onluk|birlik|yüzlük|binlik|deste|düzine|tam)/i.test(after)
      )
        continue;
      // "= 2a", "= 3 + b" gibi sağ tarafı yarım kalan ifadeler
      if (/^[a-zçğıöşü□_?]/i.test(after) && (/[-+*×x·÷/:−–(]\s*$/.test(right) || /\d$/.test(right)))
        continue;
      const a = evaluate(leftExpr, 'tr');
      const b = evaluate(right.trim(), 'tr');
      if (a && b && !sameValue(a, b)) return `${leftExpr} = ${right.trim()}`;
    }
  }
  return null;
}
