import { openDB } from 'idb';

/**
 * Öğretmen cihaz kilidi (PIN). Hesap değildir: yalnızca bu cihazda, tuzlu PBKDF2 özeti olarak durur,
 * sunucuya gitmez. Kimlik doğrulamaz; öğrencinin kazara/kolayca onay ve imza ekranlarına girmesini zorlaştırır.
 * PIN unutulursa tek yol tarayıcı verisini silmektir (defter de silinir).
 */
const DB_NAME = 'ilmek-ogretmen-kilit';
const STORE = 'kv';
const KEY = 'pin';
const ITER = 150_000;
export const PIN_RE = /^\d{4,6}$/;
export const MAX_FAILS = 5;
export const LOCK_SECONDS = 30;

interface PinRecord {
  salt: string;
  hash: string;
  iter: number;
  fails: number;
  lockUntil: number;
}

export type PinCheck =
  | { ok: true }
  | { ok: false; reason: 'wrong'; left: number }
  | { ok: false; reason: 'locked'; waitSec: number }
  | { ok: false; reason: 'no_pin' };

async function db(name: string) {
  return openDB(name, 1, {
    upgrade(d) {
      d.createObjectStore(STORE);
    },
  });
}

const b64 = (u: Uint8Array): string => btoa(String.fromCharCode(...u));
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(pin: string, salt: Uint8Array, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter },
    key,
    256,
  );
  return b64(new Uint8Array(bits));
}

async function read(name: string): Promise<PinRecord | undefined> {
  const d = await db(name);
  try {
    return (await d.get(STORE, KEY)) as PinRecord | undefined;
  } finally {
    d.close();
  }
}
async function write(name: string, r: PinRecord): Promise<void> {
  const d = await db(name);
  try {
    await d.put(STORE, r, KEY);
  } finally {
    d.close();
  }
}

export async function hasPin(name = DB_NAME): Promise<boolean> {
  return (await read(name)) !== undefined;
}

export async function setPin(pin: string, name = DB_NAME): Promise<void> {
  if (!PIN_RE.test(pin)) throw new Error('BAD_PIN');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await write(name, {
    salt: b64(salt),
    hash: await derive(pin, salt, ITER),
    iter: ITER,
    fails: 0,
    lockUntil: 0,
  });
}

export async function checkPin(pin: string, name = DB_NAME, now = Date.now()): Promise<PinCheck> {
  const r = await read(name);
  if (!r) return { ok: false, reason: 'no_pin' };
  if (r.lockUntil > now) {
    return { ok: false, reason: 'locked', waitSec: Math.ceil((r.lockUntil - now) / 1000) };
  }
  const hash = await derive(pin, unb64(r.salt), r.iter);
  if (hash === r.hash) {
    await write(name, { ...r, fails: 0, lockUntil: 0 });
    return { ok: true };
  }
  const fails = r.fails + 1;
  if (fails >= MAX_FAILS) {
    await write(name, { ...r, fails: 0, lockUntil: now + LOCK_SECONDS * 1000 });
    return { ok: false, reason: 'locked', waitSec: LOCK_SECONDS };
  }
  await write(name, { ...r, fails });
  return { ok: false, reason: 'wrong', left: MAX_FAILS - fails };
}
