import { describe, expect, it } from 'vitest';
import type { TaskPackRequest } from '@ilmek/shared';
import { planTasks } from './task-plan.js';

const topic = (
  id: string,
  state: TaskPackRequest['topics'][number]['state'],
  confidence = 0.5,
) => ({ id, title: id, state, confidence });
const req = (p: Partial<TaskPackRequest>): TaskPackRequest => ({
  grade: 4,
  subject: 'matematik',
  phase: 'before',
  prefs: { format: 'steps', extraTime: false },
  recent: [],
  topics: [
    topic('kazanilan', 'mastered'),
    topic('suren', 'in_progress'),
    topic('destek', 'needs_support'),
  ],
  ...p,
});

describe('planTasks', () => {
  it.each([
    ['before', 5],
    ['road', 4],
    ['return', 3],
  ] as const)('%s → %i görev', (phase, n) => expect(planTasks(req({ phase }))).toHaveLength(n));

  it('destek gereken konu önce ve en kolay düzeyde gelir', () => {
    const plan = planTasks(req({}));
    expect(plan.map((s) => s.topicId)).toEqual(['destek', 'destek', 'suren', 'suren', 'kazanilan']);
    expect(plan[0]).toMatchObject({ purpose: 'support', difficulty: 1, stepCount: 3 });
    expect(plan[4]).toMatchObject({ purpose: 'review', stepCount: 2 });
  });

  it('çok konulu defterde bile destek gereken konu iki görev alır', () => {
    const many = Array.from({ length: 8 }, (_, i) => topic(`yeni${i}`, 'not_measured', 0));
    const plan = planTasks(req({ topics: [...many, topic('destek', 'needs_support')] }));
    expect(plan.map((s) => s.topicId).slice(0, 3)).toEqual(['destek', 'destek', 'yeni0']);
  });

  it('kazanılan konu, başka konu varken payını aşmaz', () => {
    const plan = planTasks(req({ topics: [topic('k', 'mastered'), topic('d', 'needs_support')] }));
    expect(plan.filter((s) => s.topicId === 'k')).toHaveLength(1);
  });

  it('tek konuyla ve 12 konuyla da sayıyı tutturur', () => {
    expect(planTasks(req({ topics: [topic('k', 'mastered')] }))).toHaveLength(5);
    expect(
      planTasks(
        req({ topics: Array.from({ length: 12 }, (_, i) => topic(`t${i}`, 'needs_support')) }),
      ),
    ).toHaveLength(5);
  });

  it('son sonuçlar zorluğu ayarlar', () => {
    const level = (...results: ('ok' | 'partial' | 'retry')[]) =>
      planTasks(req({ recent: results.map((result) => ({ topicId: 'suren', result })) })).find(
        (s) => s.topicId === 'suren',
      )!.difficulty;
    expect(level()).toBe(2);
    expect(level('ok')).toBe(2);
    expect(level('ok', 'ok')).toBe(3);
    expect(level('ok', 'ok', 'retry')).toBe(1);
  });

  it('uzun aradan sonra ve dönüşte hatırlatmayla başlar', () => {
    expect(planTasks(req({}))[0]!.recall).toBe(false);
    expect(planTasks(req({ daysAway: 60 }))[0]!.recall).toBe(true);
    expect(planTasks(req({ phase: 'return' }))[0]!.recall).toBe(true);
  });
});
