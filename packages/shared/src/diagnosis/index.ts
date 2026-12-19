// B-02/B-04 mantığı — 02 bölüm 4. Gövdeler M1'de (K1).
import type { TaskResult, TopicState, YolDefteriV1 } from '../defter/schema.js';
import type { DiagAnswer, DiagItem, DiagKit } from '../api/content.js';
import { notImplemented } from '../notImplemented.js';

export interface TopicScore {
  topicId: string;
  state: TopicState;
  confidence: number;
}

/** medium → (yanlışsa) easy akışı. Bitti ise null. */
export function planNextItem(_kit: DiagKit, _answers: DiagAnswer[]): DiagItem | null {
  return notImplemented('planNextItem');
}

/** Tek yanlış asla tek başına needs_support yapmaz. */
export function scoreKit(_kit: DiagKit, _answers: DiagAnswer[]): TopicScore[] {
  return notImplemented('scoreKit');
}

export function applyDiagnosis(_d: YolDefteriV1, _res: TopicScore[]): YolDefteriV1 {
  return notImplemented('applyDiagnosis');
}

export function applyTaskResult(
  _d: YolDefteriV1,
  _taskId: string,
  _topicId: string,
  _result: TaskResult,
): YolDefteriV1 {
  return notImplemented('applyTaskResult');
}
