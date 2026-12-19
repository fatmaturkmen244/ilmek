// K-05 sürüm, birleştirme ve fark — 02 bölüm 3. Gövdeler M1'de (K1).
import type { NoteTag, TopicState, YolDefteriV1 } from '../defter/schema.js';
import { notImplemented } from '../notImplemented.js';

export interface TopicChange {
  topicId: string;
  title: string;
  from: TopicState;
  to: TopicState;
}
export interface DiffResult {
  tasksDone: number;
  improved: TopicChange[];
  worsened: TopicChange[];
  newTags: NoteTag[];
  summaryChanged: boolean;
}

/** rev+1, parentRev = eski rev, updatedAt = now. */
export function bump(_d: YolDefteriV1, _now?: number): YolDefteriV1 {
  return notImplemented('bump');
}

/** Aynı id zorunlu. Öncelik: teacher > task > diagnosis > ai_draft, sonra evidenceCount, sonra at. */
export function mergeDefter(_a: YolDefteriV1, _b: YolDefteriV1): YolDefteriV1 {
  return notImplemented('mergeDefter');
}

export function diffDefter(_baseline: YolDefteriV1, _current: YolDefteriV1): DiffResult {
  return notImplemented('diffDefter');
}
