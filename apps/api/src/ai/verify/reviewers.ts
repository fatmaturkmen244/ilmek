import type { Subject } from '@ilmek/shared';
import { z } from 'zod';
import type { LlmClient } from '../llm/types.js';
import { REVIEWER_PROMPT } from '../prompts/v1/reviewer.js';
import { SOLVER_PROMPT } from '../prompts/v1/solver.js';
import type { RejectReason } from './question.js';

export interface SolvableQuestion {
  ref: string;
  stem: string;
  options: [string, string, string];
  passages: string[];
}

const solverOutput = z.object({
  answers: z.array(
    z.object({
      ref: z.string(),
      choice: z.number().int(),
      correctCount: z.number().int(),
      fromPassage: z.boolean(),
    }),
  ),
});

const reviewerOutput = z.object({
  reviews: z.array(
    z.object({
      ref: z.string(),
      stigma: z.boolean(),
      childLabor: z.boolean(),
      unsafe: z.boolean(),
      personalData: z.boolean(),
      wrongContent: z.boolean(),
    }),
  ),
});

/**
 * Madde 3-4: bağımsız çözücü. Anahtar, açıklama ve `calc` bu çağrıya parametre olarak bile girmez.
 * Yanıtı gelmeyen veya aynı ref için iki kez gelen öğe reddedilir.
 */
export async function solve(
  client: LlmClient,
  subject: Subject,
  questions: SolvableQuestion[],
  expected: ReadonlyMap<string, number>,
): Promise<Map<string, RejectReason>> {
  const { answers } = await client.generateJson({
    system: SOLVER_PROMPT,
    user: JSON.stringify({
      questions: questions.map(({ ref, stem, options, passages }) => ({
        ref,
        stem,
        options,
        passages,
      })),
    }),
    schemaName: 'solver',
    zod: solverOutput,
  });
  const rejected = new Map<string, RejectReason>();
  for (const { ref } of questions) {
    const own = answers.filter((a) => a.ref === ref);
    const a = own[0];
    if (!a || own.length !== 1) rejected.set(ref, 'solver');
    else if (a.correctCount !== 1) rejected.set(ref, 'solver_ambiguous');
    else if (a.choice !== expected.get(ref)) rejected.set(ref, 'solver');
    else if (subject !== 'matematik' && !a.fromPassage) rejected.set(ref, 'solver_passage');
  }
  return rejected;
}

/** Madde 5: LLM sınıflandırıcı; ayrıca anlatımdaki bilgi yanlışlarını arar. */
export async function review(
  client: LlmClient,
  texts: { ref: string; text: string }[],
): Promise<Map<string, RejectReason>> {
  const { reviews } = await client.generateJson({
    system: REVIEWER_PROMPT,
    user: JSON.stringify({ texts: texts.map(({ ref, text }) => ({ ref, text })) }),
    schemaName: 'reviewer',
    zod: reviewerOutput,
  });
  const rejected = new Map<string, RejectReason>();
  for (const { ref } of texts) {
    const own = reviews.filter((r) => r.ref === ref);
    if (own.length === 0) rejected.set(ref, 'review');
    else if (own.some((r) => r.stigma || r.childLabor || r.unsafe || r.personalData))
      rejected.set(ref, 'review');
    else if (own.some((r) => r.wrongContent)) rejected.set(ref, 'wrong_content');
  }
  return rejected;
}
