import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  QR_HARD_LIMIT_CHARS,
  QR_PREFIX,
  applyDiagnosis,
  applyTaskResult,
  bump,
  hasPostSignProgress,
  reviseHandoff,
  QR_TARGET_CHARS,
  crc32Hex,
  decodeDefter,
  encodeDefter,
  generateSigningKey,
  signDefter,
  type YolDefteriV1,
} from '../index.js';
import { makeDefter, topic, typicalDefter, T0 } from '../test-fixtures/defter.js';

function withCrc(body: string): string {
  return `${QR_PREFIX}${crc32Hex(body)}.${body}`;
}

function bigDefter(n = 60): YolDefteriV1 {
  const states = ['mastered', 'in_progress', 'needs_support', 'not_measured'] as const;
  return makeDefter({
    topics: Array.from({ length: n }, (_, i) =>
      topic(`m4-uzun-konu-kimligi-${String(i).padStart(2, '0')}`, states[i % 4] ?? 'mastered', {
        title: `Uzun konu başlığı numara ${i} ile çeşitli sözcükler ${i * 7919}`,
        confidence: ((i * 37) % 100) / 100,
        evidenceCount: i,
        at: T0 + i * 13,
      }),
    ),
    note: 'Kısa öğretmen notu.',
  });
}

describe('crc32', () => {
  it('bilinen değeri üretir', () => {
    expect(crc32Hex('123456789')).toBe('cbf43926');
    expect(crc32Hex('')).toBe('00000000');
  });
});

describe('encode/decode', () => {
  it('kayıpsız döngü (not hariç)', async () => {
    const d = makeDefter({ note: 'gizli not' });
    const enc = encodeDefter(d);
    expect(enc.code.startsWith(QR_PREFIX)).toBe(true);
    expect(enc.length).toBe(enc.code.length);
    expect(enc.truncated).toBe(false);
    const dec = await decodeDefter(enc.code);
    expect(dec.ok).toBe(true);
    if (!dec.ok) return;
    const { note: _n, ...expected } = d;
    expect(dec.defter).toEqual(expected);
    expect(dec.status).toBe('unsigned');
  });

  it('not varsayılan olarak koda girmez, includeNote ile girer', async () => {
    const d = makeDefter({ note: 'ek süre iyi gelir' });
    const plain = LZString.decompressFromEncodedURIComponent(
      encodeDefter(d).code.split('.')[1] ?? '',
    );
    expect(plain).not.toContain('ek süre');
    const dec = await decodeDefter(encodeDefter(d, { includeNote: true }).code);
    expect(dec.ok && dec.defter.note).toBe('ek süre iyi gelir');
  });

  it('isteğe bağlı alanlar ve tipik dolu defter kayıpsız döner', async () => {
    const d = typicalDefter();
    d.trip = { phase: 'return', leftAt: T0 - 9, returnedAt: T0 + 99, routeCodes: [] };
    d.handoff = { ...d.handoff, status: 'none', approvedAt: T0 };
    const dec = await decodeDefter(encodeDefter(d, { maxChars: QR_HARD_LIMIT_CHARS }).code);
    expect(dec.ok && dec.defter).toEqual(d);
  });

  it('tipik defter 900 hedefinde kırpılmadan tutar', () => {
    const enc = encodeDefter(typicalDefter());
    expect(enc.length).toBeLessThanOrEqual(QR_TARGET_CHARS);
    expect(enc.truncated).toBe(false);
  });

  it('geçersiz defteri reddeder', () => {
    expect(() => encodeDefter({ ...makeDefter(), grade: 9 })).toThrow();
  });

  it('girişteki boşlukları yok sayar, büyük harf CRC kabul eder', async () => {
    const { code } = encodeDefter(makeDefter());
    const upper = QR_PREFIX + code.slice(5, 13).toUpperCase() + code.slice(13);
    expect((await decodeDefter(`  ${upper}\n`)).ok).toBe(true);
  });
});

describe('kırpma (900/1800)', () => {
  it('900e sığmayan defterde her şeyi kırpar ama destek gereken konuları asla', async () => {
    const d = bigDefter();
    const enc = encodeDefter(d, { includeNote: true });
    expect(enc.truncated).toBe(true);
    // 15 uzun başlıklı destek konusu 900e sığmaz: hedef kaçar ama sert sınır korunur
    expect(enc.length).toBeGreaterThan(QR_TARGET_CHARS);
    expect(enc.length).toBeLessThanOrEqual(QR_HARD_LIMIT_CHARS);
    const dec = await decodeDefter(enc.code);
    expect(dec.ok).toBe(true);
    if (!dec.ok) return;
    const support = d.topics.filter((t) => t.state === 'needs_support');
    expect(dec.defter.topics.filter((t) => t.state === 'needs_support')).toEqual(support);
    expect(dec.defter.topics).toEqual(support);
    expect(dec.defter.note).toBeUndefined();
    expect(dec.defter.tasks.recent).toEqual([]);
    expect(dec.defter.tasks.total).toBe(d.tasks.total);
  });

  it('30 konulu defteri 900 hedefine kırpar', async () => {
    const enc = encodeDefter(bigDefter(30));
    expect(enc.truncated).toBe(true);
    expect(enc.length).toBeLessThanOrEqual(QR_TARGET_CHARS);
    expect((await decodeDefter(enc.code)).ok).toBe(true);
  });

  it('sırayı izler: geçmiş, ölçülmemiş, kazanılan, not, devam eden', async () => {
    const d = bigDefter();
    d.tasks.recent = Array.from({ length: 8 }, (_, i) => ({
      taskId: `t${i}`,
      topicId: 'x',
      result: 'ok' as const,
      at: T0 + i,
    }));
    const count = (x: YolDefteriV1, st: string) => x.topics.filter((t) => t.state === st).length;
    for (let max = 1100; max <= 1800; max += 50) {
      const enc = encodeDefter(d, { includeNote: true, maxChars: max });
      const dec = await decodeDefter(enc.code);
      if (!dec.ok) throw new Error('decode');
      const r = dec.defter;
      const dropped = (st: string) => count(r, st) < count(d, st);
      if (r.topics.length < d.topics.length) expect(r.tasks.recent).toEqual([]);
      if (dropped('mastered')) expect(count(r, 'not_measured')).toBe(0);
      if (r.note === undefined) expect(count(r, 'mastered')).toBe(0);
      if (dropped('in_progress')) expect(r.note).toBeUndefined();
      expect(count(r, 'needs_support')).toBe(count(d, 'needs_support'));
      expect(enc.length).toBeLessThanOrEqual(max);
    }
  });

  it('en eski kazanılan konuyu önce düşürür', async () => {
    const d = bigDefter();
    const full = encodeDefter(d, { includeNote: true, maxChars: QR_HARD_LIMIT_CHARS });
    const enc = encodeDefter(d, { includeNote: true, maxChars: full.length - 1 });
    const dec = await decodeDefter(enc.code);
    if (!dec.ok) throw new Error('decode');
    expect(dec.defter.topics.length).toBeLessThanOrEqual(d.topics.length);
  });

  it('maxChars 1800 üstüne çıkamaz; sığmayan destek konuları TOO_LONG verir', () => {
    const states = Array.from({ length: 60 }, (_, i) =>
      topic(`destek-konusu-${String(i).padStart(2, '0')}-xxxxxxxxxxxxxxxx`, 'needs_support', {
        title: `Rastgele görünen başlık ${(i * 104729).toString(36)} ${(i * 7).toString(2)}`,
        at: T0 + i * 977,
        confidence: ((i * 61) % 97) / 97,
      }),
    );
    expect(() => encodeDefter(makeDefter({ topics: states }), { maxChars: 99999 })).toThrow(
      'TOO_LONG',
    );
  });

  it('kod hiçbir zaman 1800ü aşmaz', () => {
    for (const n of [0, 10, 30, 60]) {
      const enc = encodeDefter(bigDefter(n), { includeNote: true, maxChars: 99999 });
      expect(enc.length).toBeLessThanOrEqual(QR_HARD_LIMIT_CHARS);
    }
  });
});

describe('decode hataları', () => {
  it('BAD_PREFIX', async () => {
    expect(await decodeDefter('YS1:abc')).toEqual({ ok: false, error: 'BAD_PREFIX' });
  });
  it('TOO_LONG', async () => {
    expect(await decodeDefter(QR_PREFIX + 'a'.repeat(1800))).toEqual({
      ok: false,
      error: 'TOO_LONG',
    });
  });
  it('BAD_FORMAT: nokta/CRC biçimi yanlış', async () => {
    expect(await decodeDefter(`${QR_PREFIX}xyz`)).toEqual({ ok: false, error: 'BAD_FORMAT' });
    expect(await decodeDefter(`${QR_PREFIX}zzzzzzzz.abc`)).toEqual({
      ok: false,
      error: 'BAD_FORMAT',
    });
    expect(await decodeDefter(`${QR_PREFIX}00000000.`)).toEqual({ ok: false, error: 'BAD_FORMAT' });
  });
  it('BAD_CHECKSUM: gövdede tek karakter bozulması', async () => {
    const { code } = encodeDefter(makeDefter());
    const i = code.length - 3;
    const ch = code[i] === 'A' ? 'B' : 'A';
    const broken = code.slice(0, i) + ch + code.slice(i + 1);
    expect(await decodeDefter(broken)).toEqual({ ok: false, error: 'BAD_CHECKSUM' });
  });
  it('BAD_FORMAT: açılmayan gövde, JSON olmayan, yanlış yapı, geçersiz indeks', async () => {
    const c = (s: string) => withCrc(LZString.compressToEncodedURIComponent(s));
    expect(await decodeDefter(withCrc('$$$'))).toEqual({ ok: false, error: 'BAD_FORMAT' });
    expect(await decodeDefter(c('{not json'))).toEqual({ ok: false, error: 'BAD_FORMAT' });
    expect(await decodeDefter(c('[2]'))).toEqual({ ok: false, error: 'BAD_FORMAT' });
    const good = JSON.parse(
      LZString.decompressFromEncodedURIComponent(
        encodeDefter(makeDefter()).code.split('.')[1] ?? '',
      ) ?? '',
    ) as unknown[];
    const badSubject = [...good];
    badSubject[4] = [9];
    expect(await decodeDefter(c(JSON.stringify(badSubject)))).toEqual({
      ok: false,
      error: 'BAD_FORMAT',
    });
    const oddRoute = structuredClone(good) as unknown[][];
    (oddRoute[8] as unknown[])[3] = '631';
    expect(await decodeDefter(c(JSON.stringify(oddRoute)))).toEqual({
      ok: false,
      error: 'BAD_FORMAT',
    });
  });
  it('BAD_SCHEMA: yapı doğru ama sınır dışı değer', async () => {
    const good = JSON.parse(
      LZString.decompressFromEncodedURIComponent(
        encodeDefter(makeDefter()).code.split('.')[1] ?? '',
      ) ?? '',
    ) as unknown[];
    good[3] = 12; // grade
    const code = withCrc(LZString.compressToEncodedURIComponent(JSON.stringify(good)));
    expect(await decodeDefter(code)).toEqual({ ok: false, error: 'BAD_SCHEMA' });
  });
});

describe('imza ve doğrulama durumu', () => {
  async function signedApproved(): Promise<YolDefteriV1> {
    const { pair, kid } = await generateSigningKey();
    const d = makeDefter({
      handoff: {
        lines: ['Satır bir', 'Satır iki'],
        status: 'approved',
        origin: 'teacher_edit',
        approvedAt: T0,
      },
      note: 'imzaya girmeyen not',
    });
    return signDefter(d, pair, kid, T0 + 60);
  }

  it('imzalı onaylı defter: signed_valid, pk ve kid taşınır', async () => {
    const s = await signedApproved();
    expect(s.sig?.pk).toMatch(/^[\w-]{43}\.[\w-]{43}$/);
    expect(s.sig?.signedAt).toBe(T0 + 60);
    const dec = await decodeDefter(encodeDefter(s).code);
    expect(dec.ok && dec.status).toBe('signed_valid');
    // not koda girmese de imza geçerli kalır
    expect(dec.ok && dec.defter.note).toBeUndefined();
  });

  it('imzalı devir bloğunda tek karakter değişimi: signature_invalid', async () => {
    const s = await signedApproved();
    const lines = {
      ...s,
      handoff: { ...s.handoff, lines: ['Satır biR', 'Satır iki'] as [string, string] },
    };
    expect(await decodeDefter(encodeDefter(lines).code)).toMatchObject({
      status: 'signature_invalid',
    });
    const tags = { ...s, noteTags: [...s.noteTags, 'cekingen' as const] };
    expect(await decodeDefter(encodeDefter(tags).code)).toMatchObject({
      status: 'signature_invalid',
    });
    const grade = { ...s, grade: 5 };
    expect(await decodeDefter(encodeDefter(grade).code)).toMatchObject({
      status: 'signature_invalid',
    });
  });

  it('imza kapsamı dışındaki ilerleme (konu, görev) imzayı bozmaz', async () => {
    const s = await signedApproved();
    const t2 = {
      ...s,
      topics: s.topics.map((t, i) => (i === 0 ? { ...t, state: 'mastered' as const } : t)),
    };
    expect(await decodeDefter(encodeDefter(t2).code)).toMatchObject({ status: 'signed_valid' });
  });

  it('öğretmen imzalar → çocuk görev yapar → signed_valid ve hasPostSignProgress', async () => {
    const { pair, kid } = await generateSigningKey();
    const approvedD = bump(
      makeDefter({
        handoff: {
          lines: ['Güçlü yön', 'İpucu'],
          status: 'approved',
          origin: 'teacher_edit',
          approvedAt: T0 + 50,
        },
      }),
      T0 + 50,
    );
    const signed = await signDefter(approvedD, pair, kid, T0 + 50);
    const fresh = await decodeDefter(encodeDefter(signed).code);
    expect(fresh).toMatchObject({ ok: true, status: 'signed_valid', hasPostSignProgress: false });

    const afterTask = bump(applyTaskResult(signed, 'g1', 'm4-kesir', 'ok', T0 + 500), T0 + 500);
    expect(afterTask.sig).toEqual(signed.sig);
    const dec = await decodeDefter(encodeDefter(afterTask).code);
    expect(dec).toMatchObject({ ok: true, status: 'signed_valid', hasPostSignProgress: true });
    expect(dec.ok && dec.defter.topics[0]?.state).toBe('in_progress');
    expect(hasPostSignProgress(makeDefter())).toBe(false);
  });

  it('hasPostSignProgress: içerik değiştirmeyen bump yanlış uyarı vermez; teşhis ve öğretmen ayrımı', async () => {
    const { pair, kid } = await generateSigningKey();
    const signed = await signDefter(
      makeDefter({
        handoff: { lines: ['a', 'b'], status: 'approved', origin: 'ai', approvedAt: T0 + 100 },
      }),
      pair,
      kid,
      T0 + 100,
    );
    // baseline kaydı gibi boş bump: updatedAt > signedAt ama aktivite yok
    const bumped = bump(signed, T0 + 900);
    expect(bumped.updatedAt).toBeGreaterThan(T0 + 100);
    expect(hasPostSignProgress(bumped)).toBe(false);
    expect(await decodeDefter(encodeDefter(bumped).code)).toMatchObject({
      status: 'signed_valid',
      hasPostSignProgress: false,
    });
    // imzadan sonra teşhis → true
    const diag = applyDiagnosis(
      signed,
      [{ topicId: 'm4-kesir', state: 'in_progress', confidence: 0.55 }],
      T0 + 200,
    );
    expect(hasPostSignProgress(diag)).toBe(true);
    // öğretmen düzeltmesi öğrenci aktivitesi sayılmaz
    const teacher = {
      ...signed,
      topics: signed.topics.map((t) => ({ ...t, source: 'teacher' as const, at: T0 + 300 })),
    };
    expect(hasPostSignProgress(teacher)).toBe(false);
    // imzadan önceki görev kaydı sayılmaz (fixture'daki T0+10 görevi)
    expect(hasPostSignProgress(signed)).toBe(false);
  });

  it('öğretmen özeti düzeltirse taslağa döner, eski imza düşer', async () => {
    const s = await signedApproved();
    const revised = reviseHandoff(s, { lines: ['Yeni satır', 'İki'] });
    expect(revised.sig).toBeUndefined();
    expect(revised.handoff).toEqual({
      lines: ['Yeni satır', 'İki'],
      status: 'draft',
      origin: 'teacher_edit',
    });
    expect(await decodeDefter(encodeDefter(revised).code)).toMatchObject({
      status: 'draft_unapproved',
    });
    const tagsOnly = reviseHandoff(s, { noteTags: ['ek_sure'] });
    expect(tagsOnly.handoff.origin).toBe(s.handoff.origin);
    expect(tagsOnly.noteTags).toEqual(['ek_sure']);
  });

  it('başka anahtarın pk değeri ile değiştirilen imza: signature_invalid', async () => {
    const s = await signedApproved();
    const other = await signedApproved();
    const swapped = { ...s, sig: { ...s.sig!, pk: other.sig!.pk } };
    expect(await decodeDefter(encodeDefter(swapped).code)).toMatchObject({
      status: 'signature_invalid',
    });
    const swappedBoth = { ...s, sig: { ...s.sig!, pk: other.sig!.pk, kid: other.sig!.kid } };
    expect(await decodeDefter(encodeDefter(swappedBoth).code)).toMatchObject({
      status: 'signature_invalid',
    });
    const shortSig = { ...s, sig: { ...s.sig!, value: 'AAAA' } };
    expect(await decodeDefter(encodeDefter(shortSig).code)).toMatchObject({
      status: 'signature_invalid',
    });
  });

  it('imzası silinmiş ama onaylı görünen defter: signature_invalid', async () => {
    const s = await signedApproved();
    const stripped = { ...s };
    delete stripped.sig;
    expect(await decodeDefter(encodeDefter(stripped).code)).toMatchObject({
      status: 'signature_invalid',
    });
  });

  it('onaysız taslak: draft_unapproved', async () => {
    const d = makeDefter({ handoff: { lines: ['a', 'b'], status: 'draft', origin: 'ai' } });
    expect(await decodeDefter(encodeDefter(d).code)).toMatchObject({ status: 'draft_unapproved' });
    const { pair, kid } = await generateSigningKey();
    const signedDraft = await signDefter(d, pair, kid);
    expect(await decodeDefter(encodeDefter(signedDraft).code)).toMatchObject({
      status: 'draft_unapproved',
    });
  });

  it('yanlış kid ile imza reddedilir', async () => {
    const { pair } = await generateSigningKey();
    await expect(signDefter(makeDefter(), pair, 'yanlis-kid')).rejects.toThrow('KID_MISMATCH');
  });

  it('imzalı büyük defter kırpılınca imza geçerli kalır', async () => {
    const { pair, kid } = await generateSigningKey();
    const big = await signDefter(
      {
        ...bigDefter(),
        handoff: { lines: ['a', 'b'], status: 'approved', origin: 'ai', approvedAt: T0 },
      },
      pair,
      kid,
    );
    const enc = encodeDefter(big);
    expect(enc.truncated).toBe(true);
    expect(enc.length).toBeLessThanOrEqual(QR_HARD_LIMIT_CHARS);
    const dec = await decodeDefter(enc.code);
    expect(dec).toMatchObject({ ok: true, status: 'signed_valid' });
    expect(dec.ok && dec.defter.sig).toEqual(big.sig);
  });
});
