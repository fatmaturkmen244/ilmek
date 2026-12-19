import { describe, expect, it } from 'vitest';
import {
  decodeDefter,
  encodeDefter,
  generateSigningKey,
  verifyDefter,
  type YolDefteriV1,
} from '@ilmek/shared';
import { fixtureDefter, T0 } from '../qr/testFixture';
import {
  approveAndSign,
  lineProblem,
  saveSummaryDraft,
  setNote,
  setTags,
  setTopicState,
  templateSummary,
  toSummaryRequest,
} from './handoff';

const noSummary = () =>
  fixtureDefter({ handoff: { lines: ['', ''], status: 'none', origin: 'template' } });

describe('toSummaryRequest (gizlilik)', () => {
  it('alias, not, id, tarih ve rota göndermez', () => {
    const d = fixtureDefter({ alias: 'GizliRumuz', note: 'ozel not' });
    const req = toSummaryRequest(d);
    const json = JSON.stringify(req);
    expect(json).not.toContain('GizliRumuz');
    expect(json).not.toContain('ozel not');
    expect(json).not.toContain(d.id);
    expect(Object.keys(req).sort()).toEqual(
      ['grade', 'phase', 'prefs', 'strengths', 'subjects', 'support', 'tags'].sort(),
    );
  });

  it('başlıktaki güvenli olmayan karakterleri temizler, destek ≤2 ve güçlü ≤3 tutar', () => {
    const d = fixtureDefter();
    d.topics = d.topics.map((t, i) => ({ ...t, title: `Konu <b>${i}</b> & "x"` }));
    expect(() => toSummaryRequest(d)).not.toThrow();
    const big = fixtureDefter({
      topics: Array.from({ length: 8 }, (_, i) => ({
        ...fixtureDefter().topics[0]!,
        id: `s${i}`,
        title: `Destek ${i}`,
        state: 'needs_support' as const,
      })),
    });
    expect(toSummaryRequest(big).support.length).toBe(2);
  });
});

describe('templateSummary', () => {
  it('tam 2 satır, her biri dolu ve ≤140 karakter', () => {
    const long = fixtureDefter({
      topics: [
        {
          ...fixtureDefter().topics[0]!,
          id: 'u1',
          title: 'A'.repeat(60),
          state: 'mastered' as const,
        },
        {
          ...fixtureDefter().topics[0]!,
          id: 'u2',
          title: 'B'.repeat(60),
          state: 'mastered' as const,
        },
        {
          ...fixtureDefter().topics[0]!,
          id: 'u3',
          title: 'C'.repeat(60),
          state: 'needs_support' as const,
        },
      ],
    });
    for (const d of [fixtureDefter(), long, noSummary(), fixtureDefter({ topics: [] })]) {
      const [a, b] = templateSummary(d);
      expect(a.length).toBeGreaterThan(0);
      expect(b.length).toBeGreaterThan(0);
      expect(a.length).toBeLessThanOrEqual(140);
      expect(b.length).toBeLessThanOrEqual(140);
    }
  });
});

describe('lineProblem', () => {
  it('boş ve uzun satırı reddeder', () => {
    expect(lineProblem(['a', 'b'])).toBeNull();
    expect(lineProblem(['a', ''])).not.toBeNull();
    expect(lineProblem(['a', 'x'.repeat(141)])).not.toBeNull();
  });
});

describe('onay ve imza (E-04)', () => {
  async function approved(): Promise<YolDefteriV1> {
    const key = await generateSigningKey();
    const draft = saveSummaryDraft(fixtureDefter(), ['Birinci.', 'İkinci.'], 'ai', T0 + 1);
    return approveAndSign(draft, key, T0 + 2);
  }

  it('onaylayınca signed_valid olur ve QR döngüsünde korunur', async () => {
    const d = await approved();
    expect(d.handoff.status).toBe('approved');
    expect(d.handoff.approvedAt).toBe(T0 + 2);
    expect(await verifyDefter(d)).toBe('signed_valid');
    const dec = await decodeDefter(encodeDefter(d).code);
    expect(dec.ok && dec.status).toBe('signed_valid');
    expect(dec.ok && dec.hasPostSignProgress).toBe(false);
  });

  it('geçersiz satırla onaylamaz', async () => {
    const key = await generateSigningKey();
    const bad = saveSummaryDraft(fixtureDefter(), ['Tek satır.', ''], 'teacher_edit');
    await expect(approveAndSign(bad, key)).rejects.toThrow('INVALID_SUMMARY');
  });

  it('onaydan sonra özet değişirse imza düşer ve taslağa döner', async () => {
    const d = await approved();
    const edited = saveSummaryDraft(d, ['Değişti.', 'İkinci.'], 'teacher_edit', T0 + 9);
    expect(edited.sig).toBeUndefined();
    expect(edited.handoff.status).toBe('draft');
    expect(await verifyDefter(edited)).toBe('draft_unapproved');
  });

  it('onaydan sonra etiket değişirse onay düşer, konu durumu değişirse imza geçerli kalır', async () => {
    const d = await approved();
    const tagged = setTags(d, ['ek_sure'], T0 + 9);
    expect(tagged.handoff.status).toBe('draft');
    expect(tagged.sig).toBeUndefined();

    const progressed = setTopicState(d, 'k1', 'in_progress', T0 + 9);
    expect(await verifyDefter(progressed)).toBe('signed_valid');
  });
});

describe('E-02 düzeltmeler', () => {
  it('setTopicState kaynak teacher, bump, güven 0.8; bilinmeyen konuyu eklemez', () => {
    const d = fixtureDefter();
    const next = setTopicState(d, 'k1', 'mastered', T0 + 5);
    const t = next.topics.find((x) => x.id === 'k1')!;
    expect(t.state).toBe('mastered');
    expect(t.source).toBe('teacher');
    expect(t.confidence).toBe(0.8);
    expect(t.evidenceCount).toBe(2);
    expect(next.rev).toBe(d.rev + 1);
    expect(setTopicState(d, 'yok', 'mastered')).toBe(d);
  });

  it('özet yokken etiket değişimi özeti taslak yapmaz', () => {
    const next = setTags(noSummary(), ['ek_sure']);
    expect(next.handoff.status).toBe('none');
    expect(next.noteTags).toEqual(['ek_sure']);
  });

  it('not kırpılır, boş not silinir', () => {
    const d = setNote(fixtureDefter(), `  ${'x'.repeat(200)}  `);
    expect(d.note?.length).toBe(120);
    expect('note' in setNote(d, '   ')).toBe(false);
  });
});
