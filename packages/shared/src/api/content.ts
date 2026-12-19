// Ortak YZ içerik tipleri — 02 bölüm 4 ve 5.
import { z } from 'zod';
import { GradeSchema, PhaseSchema, SubjectSchema } from '../defter/schema.js';
import { LIMITS } from '../constants.js';

export const ReviewStatusSchema = z.enum(['auto_verified', 'adult_approved']);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const VerificationCheckSchema = z.enum([
  'schema',
  'recompute',
  'solver',
  'passage',
  'safety',
  'readability',
]);
export const ItemVerificationSchema = z.strictObject({
  checks: z.array(VerificationCheckSchema),
  solverAgrees: z.boolean(),
});
export type ItemVerification = z.infer<typeof ItemVerificationSchema>;

const option = z.string().min(1).max(120);
const options3 = z.tuple([option, option, option]);
const correctIndex = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const topicId = z.string().min(1).max(LIMITS.topicIdMax);
const epochSec = z.number().int().nonnegative();

export const DiagItemSchema = z.strictObject({
  itemId: z.string().min(1).max(64),
  topicId,
  level: z.enum(['medium', 'easy']),
  stem: z.string().min(1).max(300),
  passage: z.string().max(600).optional(),
  options: options3,
  correctIndex,
  explainShort: z.string().max(200),
  verification: ItemVerificationSchema,
});
export type DiagItem = z.infer<typeof DiagItemSchema>;

export const DiagKitSchema = z.strictObject({
  kitId: z.string().min(1).max(64),
  grade: GradeSchema,
  subject: SubjectSchema,
  items: z
    .array(DiagItemSchema)
    .min(1)
    .max(LIMITS.diagTopicsMax * 2),
  reviewStatus: ReviewStatusSchema,
  generatedAt: epochSec,
});
export type DiagKit = z.infer<typeof DiagKitSchema>;

export const DiagAnswerSchema = z.strictObject({ itemId: z.string().min(1), chosen: correctIndex });
export type DiagAnswer = z.infer<typeof DiagAnswerSchema>;

export const TaskStepSchema = z.strictObject({
  kind: z.enum(['explain', 'example', 'practice']),
  text: z.string().min(1).max(400),
  passage: z.string().max(600).optional(),
});
export type TaskStep = z.infer<typeof TaskStepSchema>;

export const MiniCheckSchema = z.strictObject({
  stem: z.string().min(1).max(300),
  options: options3,
  correctIndex,
  explainShort: z.string().max(200),
});
export type MiniCheck = z.infer<typeof MiniCheckSchema>;

export const MicroTaskSchema = z.strictObject({
  taskId: z.string().min(1).max(64),
  topicId,
  minutes: z.union([z.literal(5), z.literal(7)]),
  title: z.string().min(1).max(80),
  steps: z.array(TaskStepSchema).min(2).max(3),
  check: MiniCheckSchema,
  verification: ItemVerificationSchema,
});
export type MicroTask = z.infer<typeof MicroTaskSchema>;

export const TaskPackSchema = z.strictObject({
  packId: z.string().min(1).max(64),
  grade: GradeSchema,
  subject: SubjectSchema,
  phase: PhaseSchema,
  tasks: z.array(MicroTaskSchema).min(3).max(5),
  reviewStatus: ReviewStatusSchema,
  generatedAt: epochSec,
});
export type TaskPack = z.infer<typeof TaskPackSchema>;

export const CurriculumTopicSchema = z.strictObject({
  id: topicId,
  title: z.string().min(1).max(LIMITS.topicTitleMax),
  order: z.number().int().nonnegative(),
  prereq: z.array(topicId),
});
export type CurriculumTopic = z.infer<typeof CurriculumTopicSchema>;

export const CurriculumMapSchema = z.strictObject({
  mapId: z.string().min(1).max(64),
  grade: GradeSchema,
  subject: SubjectSchema,
  alignment: z.literal('unverified'),
  topics: z.array(CurriculumTopicSchema).min(8).max(20),
  generatedAt: epochSec,
});
export type CurriculumMap = z.infer<typeof CurriculumMapSchema>;

export const AiModeSchema = z.enum(['live', 'mock', 'off']);
export type AiMode = z.infer<typeof AiModeSchema>;

export const ApiErrorCodeSchema = z.enum([
  'AI_OFF',
  'AI_UNAVAILABLE',
  'VERIFICATION_FAILED',
  'BAD_REQUEST',
  'NO_CONSENT',
  'RATE_LIMITED',
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: ApiErrorCodeSchema,
    retryable: z.boolean(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
