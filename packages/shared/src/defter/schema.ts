// K-01 YolDefteriV1 — 02-SOZLESMELER.md bölüm 1. Zod şeması tek kaynaktır.
import { z } from 'zod';
import { ALL_SUBJECTS, GRADE_MAX, GRADE_MIN, LIMITS, NOTE_TAGS } from '../constants.js';

export const TopicStateSchema = z.enum([
  'mastered',
  'in_progress',
  'needs_support',
  'not_measured',
]);
export const TopicSourceSchema = z.enum(['diagnosis', 'task', 'teacher', 'ai_draft']);
export const PhaseSchema = z.enum(['before', 'road', 'return']);
export const FormatPrefSchema = z.enum(['visual', 'example', 'steps']);
export const SubjectSchema = z.enum(ALL_SUBJECTS);
export const NoteTagSchema = z.enum(NOTE_TAGS);
export const TaskResultSchema = z.enum(['ok', 'partial', 'retry']);

export type TopicState = z.infer<typeof TopicStateSchema>;
export type TopicSource = z.infer<typeof TopicSourceSchema>;
export type Phase = z.infer<typeof PhaseSchema>;
export type FormatPref = z.infer<typeof FormatPrefSchema>;
export type Subject = z.infer<typeof SubjectSchema>;
export type NoteTag = z.infer<typeof NoteTagSchema>;
export type TaskResult = z.infer<typeof TaskResultSchema>;

const epochSec = z.number().int().nonnegative();

export const GradeSchema = z.number().int().min(GRADE_MIN).max(GRADE_MAX);

export const TopicEntrySchema = z.strictObject({
  id: z.string().min(1).max(LIMITS.topicIdMax),
  title: z.string().min(1).max(LIMITS.topicTitleMax),
  subject: SubjectSchema,
  state: TopicStateSchema,
  confidence: z.number().min(0).max(1),
  evidenceCount: z.number().int().min(0).max(LIMITS.evidenceMax),
  source: TopicSourceSchema,
  at: epochSec,
});
export type TopicEntry = z.infer<typeof TopicEntrySchema>;

export const TaskLogEntrySchema = z.strictObject({
  taskId: z.string().min(1).max(64),
  topicId: z.string().min(1).max(LIMITS.topicIdMax),
  result: TaskResultSchema,
  at: epochSec,
});
export type TaskLogEntry = z.infer<typeof TaskLogEntrySchema>;

const handoffLine = z.string().max(LIMITS.handoffLineMax);

export const HandoffSummarySchema = z.strictObject({
  lines: z.tuple([handoffLine, handoffLine]),
  status: z.enum(['none', 'draft', 'approved']),
  origin: z.enum(['ai', 'template', 'teacher_edit']),
  approvedAt: epochSec.optional(),
});
export type HandoffSummary = z.infer<typeof HandoffSummarySchema>;

export const DefterSigSchema = z.strictObject({
  alg: z.literal('ES256'),
  kid: z.string().min(1).max(64),
  value: z.string().min(1),
  signedAt: epochSec,
  demo: z.literal(true),
  /** İmza açık anahtarı: kompakt P-256 JWK "x.y" (base64url). kid bunun parmak izidir. */
  pk: z.string().regex(/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/),
});
export type DefterSig = z.infer<typeof DefterSigSchema>;

/** İl plaka kodu: 01..81. */
export const RouteCodeSchema = z.string().regex(/^(0[1-9]|[1-7][0-9]|8[01])$/);

export const YolDefteriV1Schema = z.strictObject({
  v: z.literal(1),
  id: z.string().min(LIMITS.defterIdMin).max(64),
  alias: z.string().min(1).max(LIMITS.aliasMax),
  grade: GradeSchema,
  subjects: z.array(SubjectSchema).min(1),
  prefs: z.strictObject({
    format: FormatPrefSchema,
    tts: z.boolean(),
    extraTime: z.boolean(),
  }),
  topics: z.array(TopicEntrySchema).max(LIMITS.topicsMax),
  tasks: z.strictObject({
    total: z.number().int().nonnegative(),
    recent: z.array(TaskLogEntrySchema).max(LIMITS.recentTasksMax),
  }),
  trip: z.strictObject({
    phase: PhaseSchema,
    leftAt: epochSec.optional(),
    returnedAt: epochSec.optional(),
    routeCodes: z.array(RouteCodeSchema),
  }),
  handoff: HandoffSummarySchema,
  noteTags: z.array(NoteTagSchema),
  note: z.string().max(LIMITS.noteMax).optional(),
  rev: z.number().int().nonnegative(),
  parentRev: z.number().int().nonnegative(),
  updatedAt: epochSec,
  sig: DefterSigSchema.optional(),
});
export type YolDefteriV1 = z.infer<typeof YolDefteriV1Schema>;
