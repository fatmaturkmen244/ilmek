import {
  TaskPackSchema,
  type FormatPref,
  type MicroTask,
  type TaskPack,
  type TaskPackRequest,
  type TaskStep,
} from '@ilmek/shared';
import { z } from 'zod';
import { PROMPT_VERSION, SUBJECT_NAMES } from '../prompts/v1/common.js';
import { taskPackPrompt } from '../prompts/v1/task-pack.js';
import { findWrongDrawing } from '../verify/drawing.js';
import { findWrongEquation } from '../verify/math.js';
import { type CheckResult, runPipeline } from '../verify/pipeline.js';
import { checkQuestion, rawQuestion, shuffleOptions } from '../verify/question.js';
import { isReadable, readabilityLimits } from '../verify/readability.js';
import { findUnsafe } from '../verify/safety-rules.js';
import {
  type ServiceDeps,
  assertCleanTitles,
  assertSubjects,
  assertUniqueTopics,
  newId,
  nowSeconds,
} from './deps.js';
import { planTasks } from './task-plan.js';

const rawTask = z.object({
  title: z.string().trim().min(3).max(60),
  steps: z
    .array(
      z.object({
        kind: z.enum(['explain', 'example', 'practice']),
        text: z.string().trim().min(3).max(400),
        passage: z.string().trim().max(600).nullish(),
      }),
    )
    .min(2)
    .max(3),
  check: rawQuestion,
});
const MIN_TASKS = 3;
const envelope = z.object({ tasks: z.array(z.unknown()) });

/** Tercih edilen anlatım biçimi yalnızca prompttan umulmaz, çıktıda da aranır. */
export function matchesFormat(
  steps: Pick<TaskStep, 'kind' | 'text'>[],
  format: FormatPref,
): boolean {
  if (format === 'example') return steps.some((s) => s.kind === 'example');
  if (format === 'steps') return steps.some((s) => /1[.)]/.test(s.text) && /2[.)]/.test(s.text));
  return steps.some((s) => /\p{Extended_Pictographic}|[\u2500-\u25FF\u2B00-\u2BFF]/u.test(s.text));
}

const numbersIn = (text: string) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];

/** Sonucu boş bırakılmış örnek hiçbir şey öğretmez. */
export function hasUnsolvedExample(steps: Pick<TaskStep, 'kind' | 'text'>[]): boolean {
  return steps.some((s) => s.kind === 'example' && /=\s*(?:\?|_|…|\.{2,}|□|$)/u.test(s.text));
}

/** Kontrol sorusunun sayıları ve cevabı tek bir adımda birlikte geçiyorsa soru ölçmez, kopyalatır. */
export function showsAnswer(
  steps: Pick<TaskStep, 'text'>[],
  check: { stem: string; options: readonly string[]; correctIndex: number },
): boolean {
  const asked = numbersIn(check.stem);
  const answer = numbersIn(check.options[check.correctIndex] ?? '');
  if (asked.length < 2 || answer.length === 0) return false;
  return steps.some((s) => {
    const shown = new Set(numbersIn(s.text));
    return [...asked, ...answer].every((n) => shown.has(n));
  });
}

export async function getTaskPack(deps: ServiceDeps, req: TaskPackRequest): Promise<TaskPack> {
  assertSubjects(deps, [req.subject]);
  assertUniqueTopics(req.topics);
  assertCleanTitles(req.topics.map((t) => t.title));
  return deps.cache.getOrCreate('pack', { v: PROMPT_VERSION, req }, TaskPackSchema, () =>
    generate(deps, req),
  );
}

async function generate(deps: ServiceDeps, req: TaskPackRequest): Promise<TaskPack> {
  const { grade, subject, phase, prefs } = req;
  const packId = newId('pack');
  const slots = new Map(
    planTasks(req).map((slot, i): [string, typeof slot] => [`s${i + 1}`, slot]),
  );

  const tasks = await runPipeline<MicroTask>({
    llm: deps.llm,
    subject,
    refs: [...slots.keys()],
    observer: deps.observer,
    label: 'görev paketi',
    // Sözleşme 3-5 göreve izin verir: en az 3 doğrulanmış görev varsa paket yeterlidir.
    selectSufficient: (accepted) => {
      const refs = [...slots.keys()].filter((r) => accepted.has(r));
      return refs.length >= MIN_TASKS ? refs : null;
    },
    generate: async (open) => {
      const out = await deps.llm.generator.generateJson({
        system: taskPackPrompt(prefs.format),
        user: JSON.stringify({
          grade,
          subjectName: SUBJECT_NAMES[subject],
          phase,
          limits: readabilityLimits(grade, prefs.extraTime),
          slots: open.map((o) => {
            const { topicTitle, purpose, difficulty, stepCount, recall } = slots.get(o.ref)!;
            return { ...o, topicTitle, purpose, difficulty, stepCount, recall };
          }),
        }),
        schemaName: 'task_pack',
        zod: envelope,
        maxTokens: 24_000,
      });
      return out.tasks as unknown[];
    },
    check: (ref, raw): CheckResult<MicroTask> => {
      const parsed = rawTask.safeParse(raw);
      if (!parsed.success) return { ok: false, reason: 'schema' };
      const slot = slots.get(ref)!;
      const { title, steps } = parsed.data;
      if (steps.length !== slot.stepCount || !matchesFormat(steps, prefs.format))
        return { ok: false, reason: 'format' };

      const taskId = `${packId}-${ref}`;
      const q = shuffleOptions(parsed.data.check, taskId);
      const passages = steps.flatMap((s) => (s.passage ? [s.passage] : []));
      const res = checkQuestion(q, { subject, grade, passages });
      if (!res.ok) return res;
      if (subject === 'matematik' && steps.some((s) => findWrongEquation(s.text)))
        return { ok: false, reason: 'equation' };
      if (steps.some((s) => findWrongDrawing(s.text)))
        return { ok: false, reason: 'wrong_drawing' };
      if (hasUnsolvedExample(steps)) return { ok: false, reason: 'unsolved_example' };
      if (subject === 'matematik' && showsAnswer(steps, q))
        return { ok: false, reason: 'answer_shown' };
      if (!steps.every((s) => isReadable(s.text, 'step', grade, prefs.extraTime)))
        return { ok: false, reason: 'readability' };
      if ([title, ...steps.map((s) => s.text)].some(findUnsafe))
        return { ok: false, reason: 'safety_rule' };

      return {
        ok: true,
        candidate: {
          question: { stem: q.stem, options: q.options, passages },
          correctIndex: q.correctIndex,
          reviewText: [
            title,
            ...steps.flatMap((s) => [s.passage ?? '', s.text]),
            q.stem,
            ...q.options,
            q.explainShort,
          ]
            .filter(Boolean)
            .join('\n'),
          checks: res.checks,
          build: (verification) => ({
            taskId,
            topicId: slot.topicId,
            minutes: prefs.extraTime ? 7 : 5,
            title,
            steps: steps.map(({ kind, text, passage }) => ({
              kind,
              text,
              ...(passage ? { passage } : {}),
            })),
            check: {
              stem: q.stem,
              options: q.options,
              correctIndex: q.correctIndex,
              explainShort: q.explainShort,
            },
            verification,
          }),
        },
      };
    },
  });
  return {
    packId,
    grade,
    subject,
    phase,
    tasks,
    reviewStatus: 'auto_verified',
    generatedAt: nowSeconds(),
  };
}
