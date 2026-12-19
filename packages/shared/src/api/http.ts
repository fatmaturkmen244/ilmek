// HTTP API istek/yanıt şemaları — 02 bölüm 6. Hepsi strict: bilinmeyen alan reddedilir.
// İstekte alias, note, defter id, tarih, rota ASLA yoktur (KR-5).
import { z } from 'zod';
import {
  FormatPrefSchema,
  GradeSchema,
  NoteTagSchema,
  PhaseSchema,
  SubjectSchema,
  TaskResultSchema,
  TopicStateSchema,
} from '../defter/schema.js';
import { AiModeSchema } from './content.js';
import { LIMITS } from '../constants.js';
import { safeTitle } from './safeTitle.js';

const topicId = z
  .string()
  .regex(/^[a-z0-9-]+$/)
  .min(1)
  .max(LIMITS.topicIdMax);

export const HealthResponseSchema = z.strictObject({
  ok: z.literal(true),
  aiMode: AiModeSchema,
  version: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const CurriculumMapRequestSchema = z.strictObject({
  grade: GradeSchema,
  subject: SubjectSchema,
});
export type CurriculumMapRequest = z.infer<typeof CurriculumMapRequestSchema>;

export const DiagnosticKitRequestSchema = z.strictObject({
  grade: GradeSchema,
  subject: SubjectSchema,
  topics: z
    .array(z.strictObject({ id: topicId, title: safeTitle(LIMITS.topicTitleMax) }))
    .min(1)
    .max(LIMITS.diagTopicsMax),
  prefs: z.strictObject({ format: FormatPrefSchema }),
});
export type DiagnosticKitRequest = z.infer<typeof DiagnosticKitRequestSchema>;

export const TaskPackRequestSchema = z.strictObject({
  grade: GradeSchema,
  subject: SubjectSchema,
  phase: PhaseSchema,
  daysAway: z.number().int().min(0).max(366).optional(),
  topics: z
    .array(
      z.strictObject({
        id: topicId,
        title: safeTitle(LIMITS.topicTitleMax),
        state: TopicStateSchema,
        confidence: z.number().min(0).max(1),
      }),
    )
    .min(1)
    .max(LIMITS.taskPackTopicsMax),
  prefs: z.strictObject({ format: FormatPrefSchema, extraTime: z.boolean() }),
  recent: z.array(z.strictObject({ topicId, result: TaskResultSchema })).max(LIMITS.recentTasksMax),
});
export type TaskPackRequest = z.infer<typeof TaskPackRequestSchema>;

export const HandoffSummaryRequestSchema = z.strictObject({
  grade: GradeSchema,
  subjects: z.array(SubjectSchema).min(1),
  strengths: z.array(safeTitle(LIMITS.topicTitleMax)).max(LIMITS.strengthsMax),
  support: z.array(safeTitle(LIMITS.topicTitleMax)).max(LIMITS.supportMax),
  prefs: z.strictObject({ format: FormatPrefSchema }),
  phase: PhaseSchema,
  tags: z.array(NoteTagSchema),
});
export type HandoffSummaryRequest = z.infer<typeof HandoffSummaryRequestSchema>;

const handoffLine = z.string().min(1).max(LIMITS.handoffLineMax);
export const HandoffSummaryResponseSchema = z.strictObject({
  lines: z.tuple([handoffLine, handoffLine]),
  mode: AiModeSchema,
});
export type HandoffSummaryResponse = z.infer<typeof HandoffSummaryResponseSchema>;
