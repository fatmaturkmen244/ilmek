// M0 sözleşme testleri: şemalar strict, sınırlar zorlanıyor, gizli alanlar API isteğine giremiyor.
// Not: aşağıdaki nesne yalnızca test fixture'ıdır (KR-1), arayüze girmez.
import { describe, expect, it } from 'vitest';
import {
  DiagnosticKitRequestSchema,
  HandoffSummaryRequestSchema,
  YolDefteriV1Schema,
  encodeDefter,
  safeTitle,
  type YolDefteriV1,
} from './index.js';

const fixture: YolDefteriV1 = {
  v: 1,
  id: 'fx0000000000aa',
  alias: 'fixture',
  grade: 4,
  subjects: ['matematik'],
  prefs: { format: 'visual', tts: false, extraTime: false },
  topics: [],
  tasks: { total: 0, recent: [] },
  trip: { phase: 'before', routeCodes: ['63'] },
  handoff: { lines: ['', ''], status: 'none', origin: 'template' },
  noteTags: [],
  rev: 0,
  parentRev: 0,
  updatedAt: 0,
};

describe('YolDefteriV1Schema', () => {
  it('geçerli defteri kabul eder', () => {
    expect(YolDefteriV1Schema.safeParse(fixture).success).toBe(true);
  });
  it('bilinmeyen alanı reddeder (strict)', () => {
    expect(YolDefteriV1Schema.safeParse({ ...fixture, tc: '1' }).success).toBe(false);
  });
  it('sınıf 1..8 dışını reddeder', () => {
    expect(YolDefteriV1Schema.safeParse({ ...fixture, grade: 9 }).success).toBe(false);
  });
  it('uzun rumuzu ve kısa id yi reddeder', () => {
    expect(YolDefteriV1Schema.safeParse({ ...fixture, alias: 'x'.repeat(21) }).success).toBe(false);
    expect(YolDefteriV1Schema.safeParse({ ...fixture, id: 'kisa' }).success).toBe(false);
  });
  it('geçersiz plaka kodunu reddeder', () => {
    const bad = { ...fixture, trip: { phase: 'road', routeCodes: ['99'] } };
    expect(YolDefteriV1Schema.safeParse(bad).success).toBe(false);
  });
});

describe('API istek şemaları (KR-5)', () => {
  const kitReq = {
    grade: 4,
    subject: 'matematik',
    topics: [{ id: 'm4-kesirler', title: 'Kesirler' }],
    prefs: { format: 'steps' },
  };
  it('geçerli isteği kabul eder', () => {
    expect(DiagnosticKitRequestSchema.safeParse(kitReq).success).toBe(true);
  });
  it('alias veya note alanını reddeder', () => {
    expect(DiagnosticKitRequestSchema.safeParse({ ...kitReq, alias: 'a' }).success).toBe(false);
    expect(DiagnosticKitRequestSchema.safeParse({ ...kitReq, note: 'n' }).success).toBe(false);
  });
  it('en çok 6 konu kabul eder', () => {
    const topics = Array.from({ length: 7 }, (_, i) => ({ id: `t-${i}`, title: `Konu ${i}` }));
    expect(DiagnosticKitRequestSchema.safeParse({ ...kitReq, topics }).success).toBe(false);
  });
  it('handoff isteğinde serbest metin karakterlerini reddeder', () => {
    const req = {
      grade: 4,
      subjects: ['turkce'],
      strengths: ['Okuma <script>'],
      support: [],
      prefs: { format: 'visual' },
      phase: 'road',
      tags: [],
    };
    expect(HandoffSummaryRequestSchema.safeParse(req).success).toBe(false);
  });
});

describe('safeTitle', () => {
  it('Türkçe harf, rakam ve izinli noktalamayı kabul eder', () => {
    expect(safeTitle(60).safeParse('Kesirlerde toplama (1/2), %50: çğıöşü').success).toBe(true);
  });
  it('e-posta ve satır sonunu reddeder', () => {
    expect(safeTitle(60).safeParse('a@b.com').success).toBe(false);
    expect(safeTitle(60).safeParse('satır\nsonu').success).toBe(false);
  });
});

describe('M1 fonksiyonları', () => {
  it('henüz uygulanmadı, açık hata verir', () => {
    expect(() => encodeDefter(fixture)).toThrow(/NOT_IMPLEMENTED/);
  });
});
