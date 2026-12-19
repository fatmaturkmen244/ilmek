// K-02 QR codec ve bütünlük/imza — 02 bölüm 2.
// Biçim: "ILM1:" + CRC32(gövde, 8 hex) + "." + gövde; gövde = lz-string(JSON(kompakt dizi)).
import LZString from 'lz-string';
import { QR_HARD_LIMIT_CHARS, QR_PREFIX, QR_TARGET_CHARS } from '../constants.js';
import { YolDefteriV1Schema, type TopicEntry, type YolDefteriV1 } from '../defter/schema.js';
import { compact, CompactSchema, decompact } from './compact.js';
import { crc32Hex } from './crc32.js';
import { verifyDefter, type VerifyStatus } from './sign.js';

export {
  generateSigningKey,
  keyIdFromPublicKey,
  exportPublicKeyCompact,
  signDefter,
  verifyDefter,
  type VerifyStatus,
} from './sign.js';
export { canonicalJson, signingPayload } from './canonical.js';
export { crc32Hex } from './crc32.js';

export interface EncodeOptions {
  /** Not (≤120 kr) varsayılan olarak QR'a girmez. */
  includeNote?: boolean;
  /** Hedef uzunluk. Varsayılan 900 (QR_TARGET_CHARS); 1800'den büyükse 1800'e indirilir. */
  maxChars?: number;
}
export interface EncodeResult {
  /** "ILM1:" ile başlar. */
  code: string;
  length: number;
  truncated: boolean;
}
export type DecodeError = 'BAD_PREFIX' | 'BAD_CHECKSUM' | 'BAD_FORMAT' | 'BAD_SCHEMA' | 'TOO_LONG';
export type DecodeResult =
  { ok: true; defter: YolDefteriV1; status: VerifyStatus } | { ok: false; error: DecodeError };

function pack(d: YolDefteriV1, includeNote: boolean): string {
  const body = LZString.compressToEncodedURIComponent(JSON.stringify(compact(d, includeNote)));
  return `${QR_PREFIX}${crc32Hex(body)}.${body}`;
}

/** Kırpma adımları: her çağrı bir öğe atar, atacak öğe kalmayınca null döner. */
type Step = (d: YolDefteriV1) => YolDefteriV1 | null;

function dropOldestTopic(pred: (t: TopicEntry) => boolean): Step {
  return (d) => {
    let victim = -1;
    d.topics.forEach((t, i) => {
      if (pred(t) && (victim < 0 || t.at < (d.topics[victim] as TopicEntry).at)) victim = i;
    });
    if (victim < 0) return null;
    return { ...d, topics: d.topics.filter((_, i) => i !== victim) };
  };
}

const STEPS: Step[] = [
  // 1) görev geçmişi (en eski önce); toplam sayaç korunur
  (d) =>
    d.tasks.recent.length ? { ...d, tasks: { ...d.tasks, recent: d.tasks.recent.slice(1) } } : null,
  // 2) ölçülmemiş konular (bilgi taşımaz) — VARSAYIM: 02'de sırası yok, kazanılanlardan önce
  dropOldestTopic((t) => t.state === 'not_measured'),
  // 3) kazanılan konular
  dropOldestTopic((t) => t.state === 'mastered'),
  // 4) not
  (d) => {
    if (d.note === undefined) return null;
    const n = { ...d };
    delete n.note;
    return n;
  },
  // 5) devam eden konular. Destek gereken konular ASLA kırpılmaz.
  dropOldestTopic((t) => t.state === 'in_progress'),
];

/**
 * Defteri QR metnine çevirir. Hedef aşılırsa 02'deki sırayla kırpar.
 * İmzalı defterde hedef otomatik olarak sert sınırdır (1800), çünkü kırpma imzayı bozar.
 * İmzalı defter yine de kırpılırsa imza düşer ve onay "draft"a iner: kısmi veri onaylı gösterilmez.
 * Kırpma sonrası da 1800 aşılıyorsa `Error('TOO_LONG')` fırlatır.
 */
export function encodeDefter(d: YolDefteriV1, opt: EncodeOptions = {}): EncodeResult {
  const parsed = YolDefteriV1Schema.parse(d);
  const includeNote = opt.includeNote === true;
  let working: YolDefteriV1 = includeNote ? parsed : { ...parsed };
  if (!includeNote) delete working.note;

  const target = parsed.sig
    ? QR_HARD_LIMIT_CHARS
    : Math.min(Math.max(1, opt.maxChars ?? QR_TARGET_CHARS), QR_HARD_LIMIT_CHARS);

  let code = pack(working, includeNote);
  let truncated = false;
  for (const step of STEPS) {
    while (code.length > target) {
      const next = step(working);
      if (!next) break;
      if (!truncated && next.sig) {
        // ilk kırpmada imza ve onay geçersizleşir
        const { approvedAt: _a, ...h } = next.handoff;
        working = {
          ...next,
          handoff: {
            ...h,
            status: next.handoff.status === 'approved' ? 'draft' : next.handoff.status,
          },
        };
        delete working.sig;
      } else {
        working = next;
      }
      truncated = true;
      code = pack(working, includeNote);
    }
  }
  if (code.length > QR_HARD_LIMIT_CHARS) throw new Error('TOO_LONG');
  return { code, length: code.length, truncated };
}

/** QR metnini çözer, şemayı ve imzayı doğrular. Ağ isteği yapmaz. */
export async function decodeDefter(input: string): Promise<DecodeResult> {
  const code = input.trim();
  if (!code.startsWith(QR_PREFIX)) return { ok: false, error: 'BAD_PREFIX' };
  if (code.length > QR_HARD_LIMIT_CHARS) return { ok: false, error: 'TOO_LONG' };
  const rest = code.slice(QR_PREFIX.length);
  const dot = rest.indexOf('.');
  const crc = rest.slice(0, dot).toLowerCase();
  const body = rest.slice(dot + 1);
  if (dot !== 8 || !/^[0-9a-f]{8}$/.test(crc) || body.length === 0) {
    return { ok: false, error: 'BAD_FORMAT' };
  }
  if (crc32Hex(body) !== crc) return { ok: false, error: 'BAD_CHECKSUM' };

  let raw: unknown;
  try {
    const json = LZString.decompressFromEncodedURIComponent(body);
    if (!json) return { ok: false, error: 'BAD_FORMAT' };
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'BAD_FORMAT' };
  }
  const c = CompactSchema.safeParse(raw);
  if (!c.success) return { ok: false, error: 'BAD_FORMAT' };
  const built = decompact(c.data);
  if (!built) return { ok: false, error: 'BAD_FORMAT' };
  const parsed = YolDefteriV1Schema.safeParse(built);
  if (!parsed.success) return { ok: false, error: 'BAD_SCHEMA' };
  return { ok: true, defter: parsed.data, status: await verifyDefter(parsed.data) };
}
