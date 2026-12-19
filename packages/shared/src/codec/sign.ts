// ES256 (ECDSA P-256 + SHA-256) imza ve doğrulama, WebCrypto. KR-7: imza kimlik doğrulamaz,
// yalnızca "onaydan sonra içerik değişmedi" der.
import type { YolDefteriV1 } from '../defter/schema.js';
import { b64urlToBytes, bytesToB64url } from './base64url.js';
import { signingPayload } from './canonical.js';

export type VerifyStatus = 'signed_valid' | 'unsigned' | 'draft_unapproved' | 'signature_invalid';

const ALG = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN_ALG = { name: 'ECDSA', hash: 'SHA-256' } as const;

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new Error('WEBCRYPTO_UNAVAILABLE');
  return s;
}

const utf8 = (s: string) => new TextEncoder().encode(s);

/** Açık anahtarı kompakt "x.y" (base64url) biçimine çevirir. */
export async function exportPublicKeyCompact(publicKey: CryptoKey): Promise<string> {
  const jwk = await subtle().exportKey('jwk', publicKey);
  if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) throw new Error('BAD_KEY');
  return `${jwk.x}.${jwk.y}`;
}

async function importPublicKeyCompact(pk: string): Promise<CryptoKey> {
  const [x, y] = pk.split('.');
  if (!x || !y) throw new Error('BAD_PK');
  return subtle().importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ext: true }, ALG, false, [
    'verify',
  ]);
}

/** Anahtar parmak izi (kid): SHA-256("x.y") ilk 12 bayt, base64url (16 karakter). */
export async function keyIdFromCompact(pk: string): Promise<string> {
  const h = new Uint8Array(await subtle().digest('SHA-256', utf8(pk)));
  return bytesToB64url(h.slice(0, 12));
}

export async function keyIdFromPublicKey(publicKey: CryptoKey): Promise<string> {
  return keyIdFromCompact(await exportPublicKeyCompact(publicKey));
}

/** Cihazda yeni imza anahtarı üretir. Özel anahtar çıkarılamaz (extractable: false). */
export async function generateSigningKey(): Promise<{ pair: CryptoKeyPair; kid: string }> {
  const pair = await subtle().generateKey(ALG, false, ['sign', 'verify']);
  return { pair, kid: await keyIdFromPublicKey(pair.publicKey) };
}

/**
 * Devir bloğunu imzalar (signedBlock: v, id, grade, subjects, handoff, noteTags). Var olan imza
 * değiştirilir. signedAt = now; sonradan ilerleme `updatedAt > sig.signedAt` ile anlaşılır.
 * `kid` açık anahtarın parmak izi olmalı (keyIdFromPublicKey), değilse hata.
 */
export async function signDefter(
  d: YolDefteriV1,
  key: CryptoKeyPair,
  kid: string,
  now: number = Math.floor(Date.now() / 1000),
): Promise<YolDefteriV1> {
  const pk = await exportPublicKeyCompact(key.publicKey);
  if ((await keyIdFromCompact(pk)) !== kid) throw new Error('KID_MISMATCH');
  const unsigned: YolDefteriV1 = { ...d };
  delete unsigned.sig;
  const raw = await subtle().sign(SIGN_ALG, key.privateKey, utf8(signingPayload(unsigned)));
  return {
    ...unsigned,
    sig: {
      alg: 'ES256',
      kid,
      value: bytesToB64url(new Uint8Array(raw)),
      signedAt: now,
      demo: true,
      pk,
    },
  };
}

async function signatureOk(d: YolDefteriV1): Promise<boolean> {
  const sig = d.sig;
  if (!sig) return false;
  try {
    if ((await keyIdFromCompact(sig.pk)) !== sig.kid) return false;
    const key = await importPublicKeyCompact(sig.pk);
    const value = b64urlToBytes(sig.value);
    if (value.length !== 64) return false;
    return await subtle().verify(SIGN_ALG, key, value, utf8(signingPayload(d)));
  } catch {
    return false;
  }
}

/**
 * Doğrulama durumu:
 * - imza var, geçerli: handoff taslaksa `draft_unapproved`, değilse `signed_valid`
 * - imza var, geçersiz: `signature_invalid`
 * - imza yok, handoff "approved": `signature_invalid` (elle değiştirilmiş onay bayrağı, E-04)
 * - imza yok, handoff "draft": `draft_unapproved`
 * - aksi halde `unsigned`
 */
export async function verifyDefter(d: YolDefteriV1): Promise<VerifyStatus> {
  if (d.sig) {
    if (!(await signatureOk(d))) return 'signature_invalid';
    return d.handoff.status === 'draft' ? 'draft_unapproved' : 'signed_valid';
  }
  if (d.handoff.status === 'approved') return 'signature_invalid';
  if (d.handoff.status === 'draft') return 'draft_unapproved';
  return 'unsigned';
}

/**
 * İmzadan sonra gerçek öğrenci aktivitesi var mı: `tasks.recent` içinde `at > sig.signedAt` olan
 * bir görev ya da kaynağı `task`/`diagnosis` olup `at > sig.signedAt` olan bir konu.
 * Yalnızca `updatedAt`'e bakılmaz: içerik değiştirmeyen bir `bump()` (ör. baseline kaydı) yanlış
 * "onaydan sonra yeni görev" uyarısı üretmesin. İmza yoksa false.
 */
export function hasPostSignProgress(d: YolDefteriV1): boolean {
  if (!d.sig) return false;
  const signedAt = d.sig.signedAt;
  return (
    d.tasks.recent.some((r) => r.at > signedAt) ||
    d.topics.some((t) => (t.source === 'task' || t.source === 'diagnosis') && t.at > signedAt)
  );
}
