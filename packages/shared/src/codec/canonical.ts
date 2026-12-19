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
 * İmzalanan içerik: yalnızca öğretmenin onaylayıp mühürlediği sabit devir bloğu.
 * Görev/teşhis ilerlemesi (topics, tasks) ve not imzanın dışındadır; böylece çocuk yolda
 * çalışırken imza geçerli kalır. Bloktaki tek karakter değişimi imzayı bozar.
 */
export function signedBlock(d: YolDefteriV1) {
  const { lines, status, origin, approvedAt } = d.handoff;
  return {
    v: d.v,
    id: d.id,
    grade: d.grade,
    subjects: d.subjects,
    handoff: { lines, status, origin, approvedAt },
    noteTags: d.noteTags,
  };
}

export function signingPayload(d: YolDefteriV1): string {
  return canonicalJson(signedBlock(d));
}
