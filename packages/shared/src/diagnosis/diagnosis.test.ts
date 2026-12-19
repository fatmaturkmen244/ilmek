import { describe, expect, it } from 'vitest';
import {
  applyDiagnosis,
  applyTaskResult,
  planNextItem,
  scoreKit,
  type DiagAnswer,
  type YolDefteriV1,
} from '../index.js';
import { item, kit, makeDefter, topic, T0 } from '../test-fixtures/defter.js';

// doğru cevap 0; 1 yanlış
const right = (id: string): DiagAnswer => ({ itemId: id, chosen: 0 });
const wrong = (id: string): DiagAnswer => ({ itemId: id, chosen: 1 });

const k = kit([
  item('t1', 'medium'),
  item('t1', 'easy'),
  item('t2', 'easy'),
  item('t2', 'medium'),
  item('t3', 'easy'),
]);

describe('planNextItem', () => {
  it('önce medium, yanlışsa easy, doğruysa sonraki konu', () => {
    expect(planNextItem(k, [])?.itemId).toBe('t1-medium');
    expect(planNextItem(k, [wrong('t1-medium')])?.itemId).toBe('t1-easy');
    expect(planNextItem(k, [right('t1-medium')])?.itemId).toBe('t2-medium');
    expect(
      planNextItem(k, [wrong('t1-medium'), right('t1-easy'), right('t2-medium')])?.itemId,
    ).toBe('t3-easy');
  });
  it('medium olmayan konuda easy sorulur, bitince null', () => {
    const answers = [right('t1-medium'), right('t2-medium'), wrong('t3-easy')];
    expect(planNextItem(k, answers)).toBeNull();
  });
  it('yinelenen seviye yok sayılır', () => {
    const dup = kit([item('t1', 'medium'), { ...item('t1', 'medium'), itemId: 'dup' }]);
    expect(planNextItem(dup, [right('t1-medium')])).toBeNull();
  });
});

describe('scoreKit', () => {
  const score = (answers: DiagAnswer[]) =>
    Object.fromEntries(scoreKit(k, answers).map((s) => [s.topicId, s]));

  it('medium doğru → mastered 0.65', () => {
    expect(score([right('t1-medium')]).t1).toEqual({
      topicId: 't1',
      state: 'mastered',
      confidence: 0.65,
    });
  });
  it('medium yanlış + easy doğru → in_progress 0.55', () => {
    expect(score([wrong('t1-medium'), right('t1-easy')]).t1).toMatchObject({
      state: 'in_progress',
      confidence: 0.55,
    });
  });
  it('ikisi yanlış → needs_support 0.55', () => {
    expect(score([wrong('t1-medium'), wrong('t1-easy')]).t1).toMatchObject({
      state: 'needs_support',
      confidence: 0.55,
    });
  });
  it('tek yanlış tek başına needs_support yapmaz', () => {
    expect(score([wrong('t1-medium')]).t1?.state).toBe('not_measured');
    expect(score([wrong('t3-easy')]).t3?.state).toBe('not_measured');
    const onlyMedium = kit([item('x', 'medium')]);
    expect(scoreKit(onlyMedium, [wrong('x-medium')])[0]?.state).toBe('not_measured');
  });
  it('yanıt yoksa not_measured; yalnız easy doğru → in_progress', () => {
    const s = score([right('t3-easy')]);
    expect(s.t1).toMatchObject({ state: 'not_measured', confidence: 0 });
    expect(s.t3?.state).toBe('in_progress');
  });
  it('konu sırası kit sırasıdır', () => {
    expect(scoreKit(k, []).map((s) => s.topicId)).toEqual(['t1', 't2', 't3']);
  });
});

describe('applyDiagnosis', () => {
  it('sonuçları işler, not_measured ve defterde olmayan konuyu atlar', () => {
    const d = makeDefter({
      topics: [
        topic('t1', 'not_measured', { evidenceCount: 0, source: 'ai_draft' }),
        topic('t2', 'in_progress'),
      ],
    });
    const out = applyDiagnosis(
      d,
      [
        { topicId: 't1', state: 'mastered', confidence: 0.65 },
        { topicId: 't2', state: 'not_measured', confidence: 0 },
        { topicId: 'yok', state: 'needs_support', confidence: 0.55 },
      ],
      T0 + 5,
    );
    expect(out.topics[0]).toMatchObject({
      state: 'mastered',
      confidence: 0.65,
      evidenceCount: 1,
      source: 'diagnosis',
      at: T0 + 5,
    });
    expect(out.topics[1]).toEqual(d.topics[1]);
    expect(out.topics).toHaveLength(2);
    expect(out.rev).toBe(d.rev);
    expect(applyDiagnosis(d, []).topics).toEqual(d.topics);
  });
});

describe('applyTaskResult', () => {
  const base = (
    state: YolDefteriV1['topics'][number]['state'],
    recent: YolDefteriV1['tasks']['recent'] = [],
  ) =>
    makeDefter({
      topics: [topic('x', state, { confidence: 0.5 })],
      tasks: { total: recent.length, recent },
    });

  it('ok: needs_support → in_progress, güven +0.1, günlüğe yazılır', () => {
    const out = applyTaskResult(base('needs_support'), 'g1', 'x', 'ok', T0 + 1);
    expect(out.topics[0]).toMatchObject({
      state: 'in_progress',
      confidence: 0.6,
      source: 'task',
      at: T0 + 1,
      evidenceCount: 2,
    });
    expect(out.tasks).toEqual({
      total: 1,
      recent: [{ taskId: 'g1', topicId: 'x', result: 'ok', at: T0 + 1 }],
    });
  });
  it('ok: not_measured → in_progress', () => {
    expect(applyTaskResult(base('not_measured'), 'g', 'x', 'ok').topics[0]?.state).toBe(
      'in_progress',
    );
  });
  it('mastered için ardışık 2 ok gerekir', () => {
    const once = applyTaskResult(base('in_progress'), 'g1', 'x', 'ok', T0);
    expect(once.topics[0]?.state).toBe('in_progress');
    const twice = applyTaskResult(once, 'g2', 'x', 'ok', T0 + 1);
    expect(twice.topics[0]?.state).toBe('mastered');
    // araya partial girerse ardışıklık bozulur
    const broken = applyTaskResult(applyTaskResult(once, 'g2', 'x', 'partial'), 'g3', 'x', 'ok');
    expect(broken.topics[0]?.state).toBe('in_progress');
    // başka konunun sonucu ardışıklığı bozmaz
    const other = applyTaskResult(once, 'g9', 'baska', 'retry');
    expect(applyTaskResult(other, 'g3', 'x', 'ok').topics[0]?.state).toBe('mastered');
  });
  it('partial: durum değişmez, güven +0.05', () => {
    expect(applyTaskResult(base('needs_support'), 'g', 'x', 'partial').topics[0]).toMatchObject({
      state: 'needs_support',
      confidence: 0.55,
    });
  });
  it('retry: durum ve güven korunur (kötüleşmez)', () => {
    expect(applyTaskResult(base('mastered'), 'g', 'x', 'retry').topics[0]).toMatchObject({
      state: 'mastered',
      confidence: 0.5,
    });
  });
  it('güven 1i, kanıt 255i aşmaz; günlük en çok 8', () => {
    let d = makeDefter({
      topics: [topic('x', 'mastered', { confidence: 0.98, evidenceCount: 255 })],
    });
    for (let i = 0; i < 10; i++) d = applyTaskResult(d, `g${i}`, 'x', 'ok', T0 + i);
    expect(d.topics[0]).toMatchObject({ confidence: 1, evidenceCount: 255 });
    expect(d.tasks.recent).toHaveLength(8);
    expect(d.tasks.recent[0]?.taskId).toBe('g2');
    expect(d.tasks.total).toBe(12);
  });
  it('defterde olmayan konu: yalnızca günlüğe yazılır', () => {
    const d = base('in_progress');
    const out = applyTaskResult(d, 'g', 'yok', 'ok');
    expect(out.topics).toEqual(d.topics);
    expect(out.tasks.total).toBe(1);
  });
});
