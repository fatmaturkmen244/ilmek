import { describe, expect, it } from 'vitest';
import { bump, diffDefter, mergeDefter, YolDefteriV1Schema, type YolDefteriV1 } from '../index.js';
import { makeDefter, topic, T0 } from '../test-fixtures/defter.js';

const approved = {
  lines: ['a', 'b'] as [string, string],
  status: 'approved' as const,
  origin: 'teacher_edit' as const,
  approvedAt: T0,
};
const fakeSig = {
  alg: 'ES256' as const,
  kid: 'k',
  value: 'v',
  signedAt: T0,
  demo: true as const,
  pk: `${'a'.repeat(43)}.${'b'.repeat(43)}`,
};

describe('bump', () => {
  it('rev+1, parentRev=eski rev, updatedAt', () => {
    const b = bump(makeDefter({ rev: 3, parentRev: 2 }), T0 + 999);
    expect(b).toMatchObject({ rev: 4, parentRev: 3, updatedAt: T0 + 999 });
  });
  it('devir bloğuna ve imzaya dokunmaz', () => {
    const b = bump(makeDefter({ handoff: approved, sig: fakeSig }), T0);
    expect(b.sig).toEqual(fakeSig);
    expect(b.handoff).toEqual(approved);
  });
  it('varsayılan zaman şimdi', () => {
    expect(bump(makeDefter()).updatedAt).toBeGreaterThan(T0);
  });
});

describe('mergeDefter', () => {
  it('farklı id ile hata verir', () => {
    expect(() => mergeDefter(makeDefter(), makeDefter({ id: 'baska00000000' }))).toThrow(
      'ID_MISMATCH',
    );
  });

  it('kaynak önceliği: teacher > task > diagnosis > ai_draft', () => {
    const order = ['ai_draft', 'diagnosis', 'task', 'teacher'] as const;
    for (let i = 0; i < order.length; i++) {
      for (let j = 0; j < order.length; j++) {
        if (i === j) continue;
        const a = makeDefter({
          topics: [topic('x', 'mastered', { source: order[i], evidenceCount: 1, at: T0 + 100 })],
          updatedAt: T0 + 100,
        });
        const b = makeDefter({
          topics: [topic('x', 'needs_support', { source: order[j], evidenceCount: 9, at: T0 })],
        });
        const m = mergeDefter(a, b);
        expect(m.topics[0]?.source).toBe(order[Math.max(i, j)]);
      }
    }
  });

  it('kaynak eşitse kanıt sayısı, o da eşitse zaman', () => {
    const a = makeDefter({ topics: [topic('x', 'mastered', { evidenceCount: 5, at: T0 })] });
    const b = makeDefter({
      topics: [topic('x', 'in_progress', { evidenceCount: 2, at: T0 + 9 })],
      updatedAt: T0 + 100,
    });
    expect(mergeDefter(a, b).topics[0]?.state).toBe('mastered');
    const c = makeDefter({ topics: [topic('x', 'mastered', { evidenceCount: 2, at: T0 })] });
    expect(mergeDefter(c, b).topics[0]?.state).toBe('in_progress');
    expect(mergeDefter(b, c).topics[0]?.state).toBe('in_progress');
  });

  it('iki cihazdaki farklı değişiklikler kaybolmaz', () => {
    const base = makeDefter({
      topics: [topic('ortak', 'needs_support')],
      noteTags: ['gorsel_iyi'],
    });
    const a: YolDefteriV1 = {
      ...base,
      topics: [...base.topics, topic('sadece-a', 'mastered')],
      noteTags: ['gorsel_iyi', 'cekingen'],
      tasks: { total: 4, recent: [{ taskId: 'ta', topicId: 'ortak', result: 'ok', at: T0 + 1 }] },
      trip: { ...base.trip, routeCodes: ['63', '01'] },
      rev: 5,
      updatedAt: T0 + 200,
    };
    const b: YolDefteriV1 = {
      ...base,
      subjects: ['matematik', 'turkce'],
      topics: [
        topic('ortak', 'in_progress', { source: 'teacher' }),
        topic('sadece-b', 'in_progress'),
      ],
      noteTags: ['ek_sure'],
      tasks: {
        total: 3,
        recent: [{ taskId: 'tb', topicId: 'ortak', result: 'partial', at: T0 + 2 }],
      },
      trip: { ...base.trip, routeCodes: ['63', '07'] },
      note: 'b notu',
      rev: 7,
      updatedAt: T0 + 100,
    };
    const m = mergeDefter(a, b);
    expect(YolDefteriV1Schema.safeParse(m).success).toBe(true);
    expect(m.topics.map((t) => t.id).sort()).toEqual(['ortak', 'sadece-a', 'sadece-b']);
    expect(m.topics.find((t) => t.id === 'ortak')?.source).toBe('teacher');
    expect(m.noteTags.sort()).toEqual(['cekingen', 'ek_sure', 'gorsel_iyi']);
    expect(m.subjects).toEqual(['matematik', 'turkce']);
    expect(m.tasks.total).toBe(4);
    expect(m.tasks.recent.map((r) => r.taskId)).toEqual(['ta', 'tb']);
    expect(m.trip.routeCodes).toEqual(['63', '07', '01']);
    expect(m.note).toBe('b notu');
    expect(m).toMatchObject({ rev: 8, parentRev: 7, updatedAt: T0 + 200 });
    // simetri: konular ve sayaçlar sıradan bağımsız
    const m2 = mergeDefter(b, a);
    expect(m2.topics.map((t) => t.id).sort()).toEqual(['ortak', 'sadece-a', 'sadece-b']);
    expect(m2.rev).toBe(8);
  });

  it('son görevler tekilleşir ve en çok 8 kalır', () => {
    const mk = (n: number, off: number) =>
      Array.from({ length: n }, (_, i) => ({
        taskId: `t${i + off}`,
        topicId: 'x',
        result: 'ok' as const,
        at: T0 + i + off,
      }));
    const a = makeDefter({ tasks: { total: 10, recent: mk(6, 0) } });
    const b = makeDefter({ tasks: { total: 12, recent: mk(6, 4) } });
    const m = mergeDefter(a, b);
    expect(m.tasks.recent.map((r) => r.taskId)).toEqual([
      't2',
      't3',
      't4',
      't5',
      't6',
      't7',
      't8',
      't9',
    ]);
  });

  it('devir özeti: approved > draft > none, eşit onayda yeni approvedAt; blok aynıysa imza kalır', () => {
    const draft = {
      lines: ['d', 'd'] as [string, string],
      status: 'draft' as const,
      origin: 'ai' as const,
    };
    const a = makeDefter({ handoff: draft, updatedAt: T0 + 500 });
    const b = makeDefter({ handoff: approved, sig: fakeSig });
    const m = mergeDefter(a, b);
    // onaylı özet seçilir; birleşik devir bloğu imzalananla aynı olduğu için imza korunur
    expect(m.handoff).toEqual(approved);
    expect(m.sig).toEqual(fakeSig);
    // etiket birleşimi bloğu değiştirirse imza düşer ve özet taslağa iner
    const m3 = mergeDefter(
      makeDefter({ handoff: draft, noteTags: ['cekingen'], updatedAt: T0 + 500 }),
      b,
    );
    expect(m3.sig).toBeUndefined();
    expect(m3.handoff).toEqual({ lines: ['a', 'b'], status: 'draft', origin: 'teacher_edit' });
    const newerApproved = {
      ...approved,
      lines: ['yeni', 'yeni'] as [string, string],
      approvedAt: T0 + 9,
    };
    expect(
      mergeDefter(
        makeDefter({ handoff: approved, updatedAt: T0 + 900 }),
        makeDefter({ handoff: newerApproved }),
      ).handoff.lines,
    ).toEqual(['yeni', 'yeni']);
    expect(
      mergeDefter(
        makeDefter({ handoff: newerApproved, updatedAt: T0 + 900 }),
        makeDefter({ handoff: approved }),
      ).handoff.lines,
    ).toEqual(['yeni', 'yeni']);
    const none = {
      lines: ['', ''] as [string, string],
      status: 'none' as const,
      origin: 'template' as const,
    };
    expect(
      mergeDefter(
        makeDefter({ handoff: none, updatedAt: T0 + 900 }),
        makeDefter({ handoff: draft }),
      ).handoff.status,
    ).toBe('draft');
    expect(
      mergeDefter(
        makeDefter({ handoff: draft, updatedAt: T0 + 900 }),
        makeDefter({ handoff: none }),
      ).handoff.status,
    ).toBe('draft');
  });

  it('60 konu sınırında destek gerekenleri korur', () => {
    const a = makeDefter({
      topics: Array.from({ length: 40 }, (_, i) =>
        topic(`a${i}`, i < 5 ? 'needs_support' : 'mastered', { at: T0 + i }),
      ),
    });
    const b = makeDefter({
      topics: Array.from({ length: 40 }, (_, i) =>
        topic(`b${i}`, i < 5 ? 'needs_support' : 'not_measured', { at: T0 + i }),
      ),
    });
    const m = mergeDefter(a, b);
    expect(m.topics).toHaveLength(60);
    expect(m.topics.filter((t) => t.state === 'needs_support')).toHaveLength(10);
    expect(m.topics.filter((t) => t.state === 'mastered')).toHaveLength(35);
    expect(YolDefteriV1Schema.safeParse(m).success).toBe(true);
  });
});

describe('diffDefter', () => {
  it('iyileşen, kötüleşen, görev sayısı, yeni etiket ve özet değişimi', () => {
    const base = makeDefter({
      topics: [
        topic('a', 'needs_support'),
        topic('b', 'mastered'),
        topic('c', 'not_measured'),
        topic('d', 'in_progress'),
      ],
      tasks: { total: 2, recent: [] },
      noteTags: ['gorsel_iyi'],
    });
    const cur = makeDefter({
      topics: [
        topic('a', 'mastered'),
        topic('b', 'in_progress'),
        topic('c', 'mastered'),
        topic('d', 'in_progress'),
        topic('yeni', 'mastered'),
      ],
      tasks: { total: 7, recent: [] },
      noteTags: ['gorsel_iyi', 'ek_sure'],
      handoff: { ...base.handoff, lines: ['yeni satır', base.handoff.lines[1]] },
    });
    const r = diffDefter(base, cur);
    expect(r.tasksDone).toBe(5);
    expect(r.improved).toEqual([
      { topicId: 'a', title: 'Konu a', from: 'needs_support', to: 'mastered' },
    ]);
    expect(r.worsened).toEqual([
      { topicId: 'b', title: 'Konu b', from: 'mastered', to: 'in_progress' },
    ]);
    expect(r.newTags).toEqual(['ek_sure']);
    expect(r.summaryChanged).toBe(true);
  });
  it('değişiklik yoksa boş fark; görev sayısı negatif olmaz', () => {
    const d = makeDefter();
    const r = diffDefter(d, { ...d, tasks: { total: 0, recent: [] } });
    expect(r).toEqual({
      tasksDone: 0,
      improved: [],
      worsened: [],
      newTags: [],
      summaryChanged: false,
    });
  });
  it('yalnızca durum değişimi de özet değişimidir', () => {
    const d = makeDefter();
    expect(diffDefter(d, { ...d, handoff: { ...d.handoff, status: 'draft' } }).summaryChanged).toBe(
      true,
    );
  });
});
