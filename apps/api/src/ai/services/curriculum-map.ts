import {
  CurriculumMapSchema,
  LIMITS,
  SAFE_TITLE_RE,
  type CurriculumMap,
  type CurriculumMapRequest,
  type CurriculumTopic,
  type Subject,
} from '@ilmek/shared';
import { z } from 'zod';
import { verificationFailed } from '../errors.js';
import { SUBJECT_NAMES } from '../prompts/v1/common.js';
import { CURRICULUM_MAP_PROMPT } from '../prompts/v1/curriculum-map.js';
import { normalizeText } from '../verify/question.js';
import { review } from '../verify/reviewers.js';
import { findUnsafe } from '../verify/safety-rules.js';
import { type ServiceDeps, assertSubjects, newId, nowSeconds } from './deps.js';

const rawMap = z.object({
  topics: z.array(z.object({ key: z.string(), title: z.string(), prereq: z.array(z.string()) })),
});
type RawTopic = z.infer<typeof rawMap>['topics'][number];

const ASCII: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
};
const PREFIX: Record<Subject, string> = { matematik: 'm', turkce: 't', fen: 'f' };

function topicSlug(subject: Subject, grade: number, title: string, used: Set<string>): string {
  const slug = title
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9]/g, (c) => ASCII[c] ?? '-')
    .replace(/-+/g, '-')
    .slice(0, 34)
    .replace(/^-|-$/g, '');
  const base = `${PREFIX[subject]}${grade}-${slug || 'konu'}`;
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
}

/**
 * Konuları önkoşulu önce gelecek şekilde sıralar (Kahn). Yinelenen anahtar/başlık, listede olmayan
 * önkoşul (yetim) veya döngü varsa `null` döner.
 */
export function orderTopics(topics: RawTopic[]): RawTopic[] | null {
  const keys = new Set(topics.map((t) => t.key));
  const titles = new Set(topics.map((t) => normalizeText(t.title)));
  if (keys.size !== topics.length || titles.size !== topics.length) return null;
  if (topics.some((t) => t.prereq.some((p) => !keys.has(p)))) return null;

  const done = new Set<string>();
  const ordered: RawTopic[] = [];
  while (ordered.length < topics.length) {
    const next = topics.find((t) => !done.has(t.key) && t.prereq.every((p) => done.has(p)));
    if (!next) return null; // döngü
    done.add(next.key);
    ordered.push(next);
  }
  return ordered;
}

export async function getCurriculumMap(
  deps: ServiceDeps,
  { grade, subject }: CurriculumMapRequest,
): Promise<CurriculumMap> {
  assertSubjects(deps, [subject]);
  // Anahtarda prompt sürümü yok: konu id'leri cihazlardaki defterlerde yaşar, harita değişmemeli.
  return deps.cache.getOrCreate('map', { grade, subject }, CurriculumMapSchema, () =>
    generate(deps, grade, subject),
  );
}

async function generate(
  deps: ServiceDeps,
  grade: number,
  subject: Subject,
): Promise<CurriculumMap> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { topics: raw } = await deps.llm.generator.generateJson({
      system: CURRICULUM_MAP_PROMPT,
      user: JSON.stringify({ grade, subjectName: SUBJECT_NAMES[subject] }),
      schemaName: 'curriculum_map',
      zod: rawMap,
    });
    const cleaned = raw.map((t) => ({
      ...t,
      title: t.title
        .replace(/[–—]/g, '-')
        .replace(/\s*&\s*/g, ' ve ')
        .replace(/\s+/g, ' ')
        .trim(),
    }));
    if (cleaned.length < 8 || cleaned.length > 20) continue;
    if (
      cleaned.some(
        (t) =>
          t.title.length > LIMITS.topicTitleMax ||
          !SAFE_TITLE_RE.test(t.title) ||
          findUnsafe(t.title),
      )
    )
      continue;
    const ordered = orderTopics(cleaned);
    if (!ordered) continue;
    const flagged = await review(
      deps.llm.verifier,
      ordered.map((t) => ({ ref: t.key, text: t.title })),
    );
    if (flagged.size > 0) continue;

    const used = new Set<string>();
    const idByKey = new Map(ordered.map((t) => [t.key, topicSlug(subject, grade, t.title, used)]));
    const topics: CurriculumTopic[] = ordered.map((t, i) => ({
      id: idByKey.get(t.key)!,
      title: t.title,
      order: i + 1,
      prereq: [...new Set(t.prereq)].map((p) => idByKey.get(p)!),
    }));
    return {
      mapId: newId('map'),
      grade,
      subject,
      alignment: 'unverified',
      topics,
      generatedAt: nowSeconds(),
    };
  }
  throw verificationFailed();
}
