// K-05 sürüm, birleştirme ve fark — 02 bölüm 3.
import { LIMITS } from '../constants.js';
import type {
  HandoffSummary,
  NoteTag,
  TaskLogEntry,
  TopicEntry,
  TopicSource,
  TopicState,
  YolDefteriV1,
} from '../defter/schema.js';
import { nowSec } from '../time.js';
import { signingPayload } from '../codec/canonical.js';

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

const SOURCE_RANK: Record<TopicSource, number> = { teacher: 3, task: 2, diagnosis: 1, ai_draft: 0 };
/** Ölçülmüş durumların sırası; not_measured sıralanmaz. */
const STATE_RANK: Partial<Record<TopicState, number>> = {
  needs_support: 0,
  in_progress: 1,
  mastered: 2,
};
const KEEP_RANK: Record<TopicState, number> = {
  needs_support: 3,
  in_progress: 2,
  mastered: 1,
  not_measured: 0,
};
const HANDOFF_RANK: Record<HandoffSummary['status'], number> = { approved: 2, draft: 1, none: 0 };

/** İmza düşer, onaylı özet taslağa iner (yeniden onay + imza gerekir). */
function invalidateApproval(d: YolDefteriV1): YolDefteriV1 {
  const out = { ...d };
  delete out.sig;
  if (out.handoff.status === 'approved') {
    const { approvedAt: _a, ...h } = out.handoff;
    out.handoff = { ...h, status: 'draft' };
  }
  return out;
}

/**
 * rev+1, parentRev = eski rev, updatedAt = now. Devir bloğuna ve imzaya dokunmaz: imza yalnızca
 * devir bloğunu kapsadığı için görev/teşhis sonrası bump imzayı bozmaz.
 */
export function bump(d: YolDefteriV1, now: number = nowSec()): YolDefteriV1 {
  return { ...d, rev: d.rev + 1, parentRev: d.rev, updatedAt: now };
}

/**
 * Öğretmen devir özetini veya not etiketlerini değiştirir: özet `draft` olur (origin
 * teacher_edit), approvedAt ve eski imza düşer; yeniden onay + imza gerekir. rev artırmaz.
 */
export function reviseHandoff(
  d: YolDefteriV1,
  change: { lines?: [string, string]; noteTags?: NoteTag[] },
): YolDefteriV1 {
  const out: YolDefteriV1 = {
    ...d,
    handoff: {
      lines: change.lines ?? d.handoff.lines,
      status: 'draft',
      origin: change.lines ? 'teacher_edit' : d.handoff.origin,
    },
    noteTags: change.noteTags ?? d.noteTags,
  };
  delete out.sig;
  return out;
}

/** a, b'ye tercih edilirse pozitif. Öncelik: kaynak > evidenceCount > at. */
function compareTopic(a: TopicEntry, b: TopicEntry): number {
  return (
    SOURCE_RANK[a.source] - SOURCE_RANK[b.source] ||
    a.evidenceCount - b.evidenceCount ||
    a.at - b.at
  );
}

function union<T>(first: readonly T[], second: readonly T[]): T[] {
  return [...new Set([...first, ...second])];
}

function mergeTopics(newer: TopicEntry[], older: TopicEntry[]): TopicEntry[] {
  const olderById = new Map(older.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const out: TopicEntry[] = [];
  for (const t of newer) {
    const o = olderById.get(t.id);
    out.push(o && compareTopic(o, t) > 0 ? o : t);
    seen.add(t.id);
  }
  for (const o of older) if (!seen.has(o.id)) out.push(o);
  if (out.length <= LIMITS.topicsMax) return out;
  // Sınır aşılırsa önce ölçülmemiş, sonra kazanılan, en eski önce düşer; sıra korunur.
  const keep = new Set(
    [...out]
      .sort((x, y) => KEEP_RANK[y.state] - KEEP_RANK[x.state] || y.at - x.at)
      .slice(0, LIMITS.topicsMax),
  );
  return out.filter((t) => keep.has(t));
}

function mergeRecent(a: TaskLogEntry[], b: TaskLogEntry[]): TaskLogEntry[] {
  const byKey = new Map<string, TaskLogEntry>();
  for (const r of [...a, ...b]) byKey.set(`${r.taskId}|${r.topicId}|${r.at}`, r);
  return [...byKey.values()].sort((x, y) => x.at - y.at).slice(-LIMITS.recentTasksMax);
}

function mergeHandoff(newer: HandoffSummary, older: HandoffSummary): HandoffSummary {
  const diff = HANDOFF_RANK[older.status] - HANDOFF_RANK[newer.status];
  if (diff > 0) return older;
  if (diff < 0) return newer;
  if (newer.status === 'approved' && (older.approvedAt ?? 0) > (newer.approvedAt ?? 0))
    return older;
  return newer;
}

/**
 * İki cihazda ayrı ayrı değişmiş aynı defteri birleştirir (aynı id zorunlu, değilse hata).
 * Konular: teacher > task > diagnosis > ai_draft, eşitse evidenceCount, sonra at.
 * Etiket, rota, ders: birleşim. Görevler: toplam = büyük olan, son görevler birleşip son 8.
 * Devir özeti: approved > draft > none. Diğer alanlar updatedAt'i yeni olandan.
 * Sonuç yeni bir sürümdür: rev = max+1. Seçilen özetin imzası, birleşik devir bloğu imzalanan
 * blokla aynıysa korunur; değilse imza düşer ve onaylı özet taslağa iner.
 */
export function mergeDefter(a: YolDefteriV1, b: YolDefteriV1): YolDefteriV1 {
  if (a.id !== b.id) throw new Error('ID_MISMATCH');
  const aNewer = a.updatedAt > b.updatedAt || (a.updatedAt === b.updatedAt && a.rev >= b.rev);
  const newer = aNewer ? a : b;
  const older = aNewer ? b : a;
  const maxRev = Math.max(a.rev, b.rev);
  const handoff = mergeHandoff(newer.handoff, older.handoff);
  const handoffSide = handoff === older.handoff ? older : newer;
  const note = newer.note ?? older.note;
  const merged: YolDefteriV1 = {
    ...newer,
    subjects: union(newer.subjects, older.subjects),
    topics: mergeTopics(newer.topics, older.topics),
    tasks: {
      total: Math.max(a.tasks.total, b.tasks.total),
      recent: mergeRecent(a.tasks.recent, b.tasks.recent),
    },
    trip: { ...newer.trip, routeCodes: union(older.trip.routeCodes, newer.trip.routeCodes) },
    handoff,
    noteTags: union(newer.noteTags, older.noteTags),
    ...(note !== undefined ? { note } : {}),
    rev: maxRev + 1,
    parentRev: maxRev,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
  delete merged.sig;
  if (handoffSide.sig && signingPayload(merged) === signingPayload(handoffSide)) {
    return { ...merged, sig: handoffSide.sig };
  }
  return invalidateApproval(merged);
}

/**
 * Baseline'a göre ne değişti (E-05). Durum sırası: needs_support < in_progress < mastered.
 * not_measured olan (veya baseline'da olmayan) konular iyileşen/kötüleşen sayılmaz.
 */
export function diffDefter(baseline: YolDefteriV1, current: YolDefteriV1): DiffResult {
  const baseById = new Map(baseline.topics.map((t) => [t.id, t]));
  const improved: TopicChange[] = [];
  const worsened: TopicChange[] = [];
  for (const t of current.topics) {
    const b = baseById.get(t.id);
    if (!b) continue;
    const from = STATE_RANK[b.state];
    const to = STATE_RANK[t.state];
    if (from === undefined || to === undefined || from === to) continue;
    const change = { topicId: t.id, title: t.title, from: b.state, to: t.state };
    (to > from ? improved : worsened).push(change);
  }
  const baseTags = new Set(baseline.noteTags);
  const bh = baseline.handoff;
  const ch = current.handoff;
  return {
    tasksDone: Math.max(0, current.tasks.total - baseline.tasks.total),
    improved,
    worsened,
    newTags: current.noteTags.filter((t) => !baseTags.has(t)),
    summaryChanged:
      bh.lines[0] !== ch.lines[0] || bh.lines[1] !== ch.lines[1] || bh.status !== ch.status,
  };
}
