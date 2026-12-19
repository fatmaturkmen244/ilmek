import type { Phase, TaskPackRequest, TopicState } from '@ilmek/shared';

export interface TaskSlot {
  topicId: string;
  topicTitle: string;
  purpose: 'support' | 'practice' | 'explore' | 'review';
  difficulty: 1 | 2 | 3 | 4;
  stepCount: 2 | 3;
  recall: boolean;
}

export const TASKS_PER_PHASE: Record<Phase, 3 | 4 | 5> = { before: 5, road: 4, return: 3 };

const PRIORITY: TopicState[] = ['needs_support', 'in_progress', 'not_measured', 'mastered'];
const BASE = {
  needs_support: { purpose: 'support', difficulty: 1, stepCount: 3, share: 2 },
  in_progress: { purpose: 'practice', difficulty: 2, stepCount: 3, share: 2 },
  not_measured: { purpose: 'explore', difficulty: 2, stepCount: 3, share: 1 },
  mastered: { purpose: 'review', difficulty: 3, stepCount: 2, share: 1 },
} as const;

/** Uzun aradan sonra ilk adım hatırlatma olur. Eşik ekip varsayımıdır. */
const LONG_BREAK_DAYS = 30;

/**
 * Hangi konudan kaç görev ve hangi zorlukta üretileceğine LLM değil bu saf işlev karar verir.
 * `recent` eskiden yeniye sıralı kabul edilir.
 */
export function planTasks(req: TaskPackRequest): TaskSlot[] {
  const target = TASKS_PER_PHASE[req.phase];
  const sorted = [...req.topics].sort(
    (a, b) => PRIORITY.indexOf(a.state) - PRIORITY.indexOf(b.state) || a.confidence - b.confidence,
  );

  const picks = new Map(sorted.map((t) => [t.id, 0]));
  let left: number = target;
  // Destek gereken konular paylarının tamamını baştan alır: hem kişiselleştirmenin özü budur,
  // hem de görevlerden biri doğrulamadan geçemezse konu paketten büsbütün düşmez.
  for (const t of sorted.filter((x) => x.state === 'needs_support')) {
    const n = Math.min(left, BASE.needs_support.share);
    picks.set(t.id, n);
    left -= n;
  }
  // Önce her konunun payı, öncelik sırasıyla; yer kalırsa baştan dağıtılır (az konulu defterler).
  // Pekişmiş konular yalnızca başka konu yoksa birden çok görev alır.
  const refill = sorted.some((t) => t.state !== 'mastered')
    ? sorted.filter((t) => t.state !== 'mastered')
    : sorted;
  for (let pass = 0; left > 0; pass++) {
    for (const t of pass < 2 ? sorted : refill) {
      if (left === 0) break;
      if (pass < 2 && picks.get(t.id)! >= BASE[t.state].share) continue;
      picks.set(t.id, picks.get(t.id)! + 1);
      left--;
    }
  }

  return sorted.flatMap((t) => {
    const base = BASE[t.state];
    const results = req.recent.filter((r) => r.topicId === t.id).map((r) => r.result);
    const last = results.at(-1);
    const shift = last === 'retry' ? -1 : last === 'ok' && results.at(-2) === 'ok' ? 1 : 0;
    return Array.from({ length: picks.get(t.id)! }, (_, i) => ({
      topicId: t.id,
      topicTitle: t.title,
      purpose: base.purpose,
      difficulty: Math.min(4, Math.max(1, base.difficulty + shift)) as TaskSlot['difficulty'],
      stepCount: base.stepCount,
      recall: i === 0 && (req.phase === 'return' || (req.daysAway ?? 0) >= LONG_BREAK_DAYS),
    }));
  });
}
