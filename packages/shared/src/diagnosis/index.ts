// B-02/B-04 mantığı — 02 bölüm 4. Puanlama yerel ve deterministiktir.
import { LIMITS } from '../constants.js';
import type { TaskResult, TopicEntry, TopicState, YolDefteriV1 } from '../defter/schema.js';
import type { DiagAnswer, DiagItem, DiagKit } from '../api/content.js';
import { nowSec } from '../time.js';

export interface TopicScore {
  topicId: string;
  state: TopicState;
  confidence: number;
}

export const DIAG_CONFIDENCE = { mastered: 0.65, in_progress: 0.55, needs_support: 0.55 } as const;

interface TopicItems {
  topicId: string;
  medium?: DiagItem;
  easy?: DiagItem;
}

/** Kitteki konuları ilk görünme sırasıyla gruplar. */
function groupByTopic(kit: DiagKit): TopicItems[] {
  const map = new Map<string, TopicItems>();
  for (const item of kit.items) {
    let g = map.get(item.topicId);
    if (!g) {
      g = { topicId: item.topicId };
      map.set(item.topicId, g);
    }
    if (!g[item.level]) g[item.level] = item;
  }
  return [...map.values()];
}

/** true: doğru, false: yanlış, undefined: yanıtlanmadı. */
function correctness(
  item: DiagItem | undefined,
  answers: Map<string, number>,
): boolean | undefined {
  if (!item) return undefined;
  const chosen = answers.get(item.itemId);
  return chosen === undefined ? undefined : chosen === item.correctIndex;
}

function answerMap(answers: DiagAnswer[]): Map<string, number> {
  return new Map(answers.map((a) => [a.itemId, a.chosen]));
}

/** Sıradaki soru: konu konu önce medium, medium yanlışsa easy. Bitti ise null. */
export function planNextItem(kit: DiagKit, answers: DiagAnswer[]): DiagItem | null {
  const ans = answerMap(answers);
  for (const g of groupByTopic(kit)) {
    if (g.medium) {
      const m = correctness(g.medium, ans);
      if (m === undefined) return g.medium;
      if (m === false && g.easy && correctness(g.easy, ans) === undefined) return g.easy;
    } else if (g.easy && correctness(g.easy, ans) === undefined) {
      return g.easy;
    }
  }
  return null;
}

/**
 * medium doğru → mastered (0.65); medium yanlış + easy doğru → in_progress (0.55);
 * ikisi yanlış → needs_support (0.55); gereken yanıt eksikse not_measured (0).
 * Tek yanlış asla tek başına needs_support yapmaz.
 */
export function scoreKit(kit: DiagKit, answers: DiagAnswer[]): TopicScore[] {
  const ans = answerMap(answers);
  const notMeasured = (topicId: string): TopicScore => ({
    topicId,
    state: 'not_measured',
    confidence: 0,
  });
  return groupByTopic(kit).map(({ topicId, medium, easy }) => {
    const m = correctness(medium, ans);
    const e = correctness(easy, ans);
    if (m === true) return { topicId, state: 'mastered', confidence: DIAG_CONFIDENCE.mastered };
    // medium yanlış ya da kitte medium yok: easy'ye bakılır
    if ((m === false || !medium) && e === true) {
      return { topicId, state: 'in_progress', confidence: DIAG_CONFIDENCE.in_progress };
    }
    if (m === false && e === false) {
      return { topicId, state: 'needs_support', confidence: DIAG_CONFIDENCE.needs_support };
    }
    return notMeasured(topicId);
  });
}

const round2 = (x: number) => Math.round(x * 100) / 100;
const clamp01 = (x: number) => Math.min(1, Math.max(0, round2(x)));

function updateTopic(
  d: YolDefteriV1,
  topicId: string,
  fn: (t: TopicEntry) => TopicEntry,
): YolDefteriV1 {
  if (!d.topics.some((t) => t.id === topicId)) return d;
  return { ...d, topics: d.topics.map((t) => (t.id === topicId ? fn(t) : t)) };
}

/**
 * Teşhis sonucunu deftere işler (kaynak: diagnosis). not_measured sonuçlar mevcut durumu
 * değiştirmez. Defterde olmayan konu eklenmez (başlık yalnızca haritadan gelir).
 * rev artırmaz: çağıran bump() eder.
 */
export function applyDiagnosis(
  d: YolDefteriV1,
  res: TopicScore[],
  now: number = nowSec(),
): YolDefteriV1 {
  return res.reduce((acc, r) => {
    if (r.state === 'not_measured') return acc;
    return updateTopic(acc, r.topicId, (t) => ({
      ...t,
      state: r.state,
      confidence: clamp01(r.confidence),
      evidenceCount: Math.min(LIMITS.evidenceMax, t.evidenceCount + 1),
      source: 'diagnosis',
      at: now,
    }));
  }, d);
}

/**
 * Görev sonucunu işler. ok → bir adım iyileşir (needs_support/not_measured → in_progress →
 * mastered; mastered için aynı konuda ardışık 2 ok gerekir), güven +0.1.
 * partial → durum değişmez, güven +0.05. retry → durum ve güven değişmez (kötüleşmez).
 * Görev günlüğüne yazılır (son 8), toplam artar. rev artırmaz: çağıran bump() eder.
 */
export function applyTaskResult(
  d: YolDefteriV1,
  taskId: string,
  topicId: string,
  result: TaskResult,
  now: number = nowSec(),
): YolDefteriV1 {
  const prevForTopic = [...d.tasks.recent].reverse().find((r) => r.topicId === topicId);
  const prevOk = prevForTopic?.result === 'ok';
  const logged: YolDefteriV1 = {
    ...d,
    tasks: {
      total: d.tasks.total + 1,
      recent: [...d.tasks.recent, { taskId, topicId, result, at: now }].slice(
        -LIMITS.recentTasksMax,
      ),
    },
  };
  return updateTopic(logged, topicId, (t) => {
    let state = t.state;
    let confidence = t.confidence;
    if (result === 'ok') {
      if (state === 'needs_support' || state === 'not_measured') state = 'in_progress';
      else if (state === 'in_progress' && prevOk) state = 'mastered';
      confidence += 0.1;
    } else if (result === 'partial') {
      confidence += 0.05;
    }
    return {
      ...t,
      state,
      confidence: clamp01(confidence),
      evidenceCount: Math.min(LIMITS.evidenceMax, t.evidenceCount + 1),
      source: 'task',
      at: now,
    };
  });
}
