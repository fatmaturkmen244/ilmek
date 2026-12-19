// Kanonik JSON: anahtarlar sıralı, undefined alanlar atlanır, boşluk yok. İmza bunun üzerinden.
import type { YolDefteriV1 } from '../defter/schema.js';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

function canon(v: unknown): Json | undefined {
  if (v === undefined) return undefined;
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error('CANONICAL_NON_FINITE');
    return v;
  }
  if (Array.isArray(v)) return v.map((x) => canon(x) ?? null);
  if (typeof v === 'object') {
    const out: { [k: string]: Json } = {};
    for (const k of Object.keys(v).sort()) {
      const c = canon((v as Record<string, unknown>)[k]);
      if (c !== undefined) out[k] = c;
    }
    return out;
  }
  throw new Error('CANONICAL_UNSUPPORTED');
}

export function canonicalJson(v: unknown): string {
  return JSON.stringify(canon(v) ?? null);
}

/**
 * İmzalanan içerik: `sig` ve `note` hariç tüm defter. Not varsayılan olarak QR'a girmediği
 * için imzaya dahil edilmez (KR-5); not taşındığında da imzayı etkilemez.
 */
export function signingPayload(d: YolDefteriV1): string {
  const { sig: _sig, note: _note, ...rest } = d;
  return canonicalJson(rest);
}
