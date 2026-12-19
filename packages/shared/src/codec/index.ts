// K-02 QR codec ve bütünlük/imza — 02 bölüm 2. Gövdeler M1'de (K1).
import type { YolDefteriV1 } from '../defter/schema.js';
import { notImplemented } from '../notImplemented.js';

export type VerifyStatus = 'signed_valid' | 'unsigned' | 'draft_unapproved' | 'signature_invalid';
export interface EncodeOptions {
  includeNote?: boolean;
  /** Varsayılan 900 (QR_TARGET_CHARS). Sert sınır 1800. */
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

export function encodeDefter(_d: YolDefteriV1, _opt?: EncodeOptions): EncodeResult {
  return notImplemented('encodeDefter');
}

/** İmza doğrulaması async (WebCrypto). */
export async function decodeDefter(_code: string): Promise<DecodeResult> {
  return notImplemented('decodeDefter');
}

export async function signDefter(
  _d: YolDefteriV1,
  _key: CryptoKeyPair,
  _kid: string,
): Promise<YolDefteriV1> {
  return notImplemented('signDefter');
}
