import { LIMITS, type HandoffSummaryRequest } from '@ilmek/shared';
import { z } from 'zod';
import { verificationFailed } from '../errors.js';
import { SUBJECT_NAMES } from '../prompts/v1/common.js';
import { HANDOFF_SUMMARY_PROMPT } from '../prompts/v1/handoff-summary.js';
import { normalizeText } from '../verify/question.js';
import { review } from '../verify/reviewers.js';
import { findUnsafe } from '../verify/safety-rules.js';
import { type ServiceDeps, assertCleanTitles, assertSubjects } from './deps.js';

/** "etiket: yok; aşama: ..." gibi veri dökümü öğretmene yazılmış cümle değildir. */
const FIELD_LABEL = /(?<!\p{L})(?:etiket(?:ler)?|aşama|evre|format|tercih|phase|tags?)\s*:/u;

const rawLines = z.object({ lines: z.array(z.string()) });

/** Türkçe ekler yüzünden başlık aynen aranmaz; anlamlı sözcüklerin kökü yeterlidir. */
function mentions(line: string, title: string): boolean {
  const stems =
    normalizeText(title)
      .match(/[\p{L}\p{N}]{3,}/gu)
      ?.map((w) => w.slice(0, 5)) ?? [];
  return stems.length === 0 || stems.some((s) => normalizeText(line).includes(s));
}

/** Kişiye özel olduğu için önbelleğe YAZILMAZ (00 bölüm 7: sunucuda yalnızca harita ve paketler durur). */
export async function getHandoffSummary(
  deps: ServiceDeps,
  req: HandoffSummaryRequest,
): Promise<[string, string]> {
  assertSubjects(deps, req.subjects);
  assertCleanTitles([...req.strengths, ...req.support]);

  for (let attempt = 0; attempt < 3; attempt++) {
    const { lines } = await deps.llm.generator.generateJson({
      system: HANDOFF_SUMMARY_PROMPT,
      user: JSON.stringify({
        grade: req.grade,
        subjects: req.subjects.map((s) => SUBJECT_NAMES[s]),
        strengths: req.strengths,
        support: req.support,
        format: req.prefs.format,
        phase: req.phase,
        tags: req.tags,
      }),
      schemaName: 'handoff_summary',
      zod: rawLines,
    });
    const [first, second] = lines.map((l) => l.trim());
    if (lines.length !== 2 || !first || !second) continue;
    if (
      [first, second].some(
        (l) => l.length > LIMITS.handoffLineMax || /[\r\n]/.test(l) || findUnsafe(l),
      )
    )
      continue;
    if (FIELD_LABEL.test(`${first}\n${second}`.toLocaleLowerCase('tr-TR'))) continue;
    if (req.support[0] && !mentions(first, req.support[0])) continue;
    const flagged = await review(deps.llm.verifier, [
      { ref: 'summary', text: `${first}\n${second}` },
    ]);
    if (flagged.size > 0) continue;
    return [first, second];
  }
  throw verificationFailed();
}
