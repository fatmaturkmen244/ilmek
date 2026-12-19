import {
  DiagKitSchema,
  type DiagItem,
  type DiagKit,
  type DiagnosticKitRequest,
} from '@ilmek/shared';
import { z } from 'zod';
import { PROMPT_VERSION, SUBJECT_NAMES } from '../prompts/v1/common.js';
import { DIAGNOSTIC_KIT_PROMPT } from '../prompts/v1/diagnostic-kit.js';
import { type CheckResult, runPipeline } from '../verify/pipeline.js';
import { checkQuestion, rawQuestion, shuffleOptions } from '../verify/question.js';
import { readabilityLimits } from '../verify/readability.js';
import {
  type ServiceDeps,
  assertCleanTitles,
  assertSubjects,
  assertUniqueTopics,
  newId,
  nowSeconds,
} from './deps.js';

const rawItem = rawQuestion.extend({ passage: z.string().trim().max(600).nullish() });
const envelope = z.object({ items: z.array(z.unknown()) });

export async function getDiagnosticKit(
  deps: ServiceDeps,
  req: DiagnosticKitRequest,
): Promise<DiagKit> {
  assertSubjects(deps, [req.subject]);
  assertUniqueTopics(req.topics);
  assertCleanTitles(req.topics.map((t) => t.title));
  return deps.cache.getOrCreate('kit', { v: PROMPT_VERSION, req }, DiagKitSchema, () =>
    generate(deps, req),
  );
}

async function generate(
  deps: ServiceDeps,
  { grade, subject, topics, prefs }: DiagnosticKitRequest,
): Promise<DiagKit> {
  const kitId = newId('kit');
  const slots = new Map(
    topics
      .flatMap((topic) => (['medium', 'easy'] as const).map((level) => ({ topic, level })))
      .map((slot, i): [string, typeof slot] => [`s${i + 1}`, slot]),
  );

  const items = await runPipeline<DiagItem>({
    llm: deps.llm,
    subject,
    refs: [...slots.keys()],
    observer: deps.observer,
    label: 'teşhis kiti',
    // Bir konu ancak iki sorusu da doğrulandıysa verilir. Konuların en az yarısı tamamsa kit yeterlidir;
    // gelmeyen konular defterde "henüz ölçülmedi" kalır ve sonraki kitte yeniden istenir.
    selectSufficient: (accepted) => {
      const complete = topics.filter((t) =>
        [...slots].every(([ref, s]) => s.topic.id !== t.id || accepted.has(ref)),
      );
      if (complete.length < Math.ceil(topics.length / 2)) return null;
      const ids = new Set(complete.map((t) => t.id));
      return [...slots].filter(([, s]) => ids.has(s.topic.id)).map(([ref]) => ref);
    },
    generate: async (open) => {
      const out = await deps.llm.generator.generateJson({
        system: DIAGNOSTIC_KIT_PROMPT,
        user: JSON.stringify({
          grade,
          subjectName: SUBJECT_NAMES[subject],
          format: prefs.format,
          limits: readabilityLimits(grade),
          slots: open.map((o) => {
            const slot = slots.get(o.ref)!;
            return { ...o, topicTitle: slot.topic.title, level: slot.level };
          }),
        }),
        schemaName: 'diagnostic_kit',
        zod: envelope,
        maxTokens: 24_000,
      });
      return out.items as unknown[];
    },
    check: (ref, raw): CheckResult<DiagItem> => {
      const parsed = rawItem.safeParse(raw);
      if (!parsed.success) return { ok: false, reason: 'schema' };
      const { topic, level } = slots.get(ref)!;
      const itemId = `${kitId}-${ref}`;
      const q = shuffleOptions(parsed.data, itemId);
      const passages = q.passage ? [q.passage] : [];
      const res = checkQuestion(q, { subject, grade, passages });
      if (!res.ok) return res;
      return {
        ok: true,
        candidate: {
          question: { stem: q.stem, options: q.options, passages },
          correctIndex: q.correctIndex,
          reviewText: [...passages, q.stem, ...q.options, q.explainShort].join('\n'),
          checks: res.checks,
          build: (verification) => ({
            itemId,
            topicId: topic.id,
            level,
            stem: q.stem,
            ...(q.passage ? { passage: q.passage } : {}),
            options: q.options,
            correctIndex: q.correctIndex,
            explainShort: q.explainShort,
            verification,
          }),
        },
      };
    },
  });
  return { kitId, grade, subject, items, reviewStatus: 'auto_verified', generatedAt: nowSeconds() };
}
