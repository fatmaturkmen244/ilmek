// Defterin QR için kısa, konumsal dizi biçimi (yalnızca codec içi; dışa açık sözleşme değildir).
// Enum değerleri indeksle, zamanlar updatedAt'e göre farkla, plaka kodları birleşik dizgeyle tutulur.
// Dönüşüm kayıpsızdır: decompact(compact(d)) şema içinde d ile aynıdır.
import { z } from 'zod';
import { ALL_SUBJECTS, NOTE_TAGS } from '../constants.js';
import type { YolDefteriV1 } from '../defter/schema.js';

const STATES = ['mastered', 'in_progress', 'needs_support', 'not_measured'] as const;
const SOURCES = ['diagnosis', 'task', 'teacher', 'ai_draft'] as const;
const PHASES = ['before', 'road', 'return'] as const;
const FORMATS = ['visual', 'example', 'steps'] as const;
const RESULTS = ['ok', 'partial', 'retry'] as const;
const HSTATUS = ['none', 'draft', 'approved'] as const;
const HORIGIN = ['ai', 'template', 'teacher_edit'] as const;

const int = z.number().int();
const idx = int.nonnegative();
const optInt = int.nullable();
const bit = z.union([z.literal(0), z.literal(1)]);

const CTopic = z.tuple([z.string(), z.string(), idx, idx, z.number(), int, idx, int]);
const CTask = z.tuple([z.string(), z.string(), idx, int]);
const CTrip = z.tuple([idx, optInt, optInt, z.string()]);
const CHandoff = z.tuple([z.string(), z.string(), idx, idx, optInt]);
const CSig = z.tuple([z.string(), z.string(), int, z.string()]);

export const CompactSchema = z.tuple([
  z.literal(1), // 0 v
  z.string(), // 1 id
  z.string(), // 2 alias
  int, // 3 grade
  z.array(idx), // 4 subjects
  z.tuple([idx, bit, bit]), // 5 prefs
  z.array(CTopic), // 6 topics
  z.tuple([int, z.array(CTask)]), // 7 tasks
  CTrip, // 8 trip
  CHandoff, // 9 handoff
  z.array(idx), // 10 noteTags
  z.string().nullable(), // 11 note
  int, // 12 rev
  int, // 13 parentRev
  int, // 14 updatedAt
  CSig.nullable(), // 15 sig
]);
export type Compact = z.infer<typeof CompactSchema>;

function ix<T extends string>(list: readonly T[], v: T): number {
  const i = list.indexOf(v);
  if (i < 0) throw new Error(`COMPACT_UNKNOWN_VALUE:${v}`);
  return i;
}

class FormatError extends Error {}

function at<T>(list: readonly T[], i: number): T {
  const v = list[i];
  if (v === undefined) throw new FormatError('BAD_INDEX');
  return v;
}

export function compact(d: YolDefteriV1, includeNote: boolean): Compact {
  const base = d.updatedAt;
  return [
    1,
    d.id,
    d.alias,
    d.grade,
    d.subjects.map((s) => ix(ALL_SUBJECTS, s)),
    [ix(FORMATS, d.prefs.format), d.prefs.tts ? 1 : 0, d.prefs.extraTime ? 1 : 0],
    d.topics.map((t) => [
      t.id,
      t.title,
      ix(ALL_SUBJECTS, t.subject),
      ix(STATES, t.state),
      t.confidence,
      t.evidenceCount,
      ix(SOURCES, t.source),
      base - t.at,
    ]),
    [
      d.tasks.total,
      d.tasks.recent.map((r) => [r.taskId, r.topicId, ix(RESULTS, r.result), base - r.at]),
    ],
    [
      ix(PHASES, d.trip.phase),
      d.trip.leftAt ?? null,
      d.trip.returnedAt ?? null,
      d.trip.routeCodes.join(''),
    ],
    [
      d.handoff.lines[0],
      d.handoff.lines[1],
      ix(HSTATUS, d.handoff.status),
      ix(HORIGIN, d.handoff.origin),
      d.handoff.approvedAt ?? null,
    ],
    d.noteTags.map((t) => ix(NOTE_TAGS, t)),
    includeNote && d.note !== undefined ? d.note : null,
    d.rev,
    d.parentRev,
    d.updatedAt,
    d.sig ? [d.sig.kid, d.sig.value, d.sig.signedAt, d.sig.pk] : null,
  ];
}

/** Konumsal diziden defter nesnesi kurar. Şema doğrulaması çağıranda yapılır. */
export function decompact(c: Compact): YolDefteriV1 | null {
  try {
    const [
      ,
      id,
      alias,
      grade,
      subjects,
      prefs,
      topics,
      tasks,
      trip,
      handoff,
      tags,
      note,
      rev,
      parentRev,
      updatedAt,
      sig,
    ] = c;
    const base = updatedAt;
    const routes = trip[3];
    if (routes.length % 2 !== 0) return null;
    const d: YolDefteriV1 = {
      v: 1,
      id,
      alias,
      grade,
      subjects: subjects.map((i) => at(ALL_SUBJECTS, i)),
      prefs: { format: at(FORMATS, prefs[0]), tts: prefs[1] === 1, extraTime: prefs[2] === 1 },
      topics: topics.map((t) => ({
        id: t[0],
        title: t[1],
        subject: at(ALL_SUBJECTS, t[2]),
        state: at(STATES, t[3]),
        confidence: t[4],
        evidenceCount: t[5],
        source: at(SOURCES, t[6]),
        at: base - t[7],
      })),
      tasks: {
        total: tasks[0],
        recent: tasks[1].map((r) => ({
          taskId: r[0],
          topicId: r[1],
          result: at(RESULTS, r[2]),
          at: base - r[3],
        })),
      },
      trip: {
        phase: at(PHASES, trip[0]),
        ...(trip[1] !== null ? { leftAt: trip[1] } : {}),
        ...(trip[2] !== null ? { returnedAt: trip[2] } : {}),
        routeCodes: routes.match(/.{2}/g) ?? [],
      },
      handoff: {
        lines: [handoff[0], handoff[1]],
        status: at(HSTATUS, handoff[2]),
        origin: at(HORIGIN, handoff[3]),
        ...(handoff[4] !== null ? { approvedAt: handoff[4] } : {}),
      },
      noteTags: tags.map((i) => at(NOTE_TAGS, i)),
      ...(note !== null ? { note } : {}),
      rev,
      parentRev,
      updatedAt,
      ...(sig
        ? {
            sig: {
              alg: 'ES256' as const,
              kid: sig[0],
              value: sig[1],
              signedAt: sig[2],
              demo: true as const,
              pk: sig[3],
            },
          }
        : {}),
    };
    return d;
  } catch (e) {
    if (e instanceof FormatError) return null;
    throw e;
  }
}
