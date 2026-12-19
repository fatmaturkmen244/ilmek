import { randomBytes } from 'node:crypto';
import type { Subject } from '@ilmek/shared';
import type { FileCache } from '../cache/file-cache.js';
import { badRequest } from '../errors.js';
import type { LlmPair } from '../llm/types.js';
import { findUnsafe } from '../verify/safety-rules.js';
import type { PipelineObserver } from '../verify/pipeline.js';

export interface ServiceDeps {
  llm: LlmPair;
  cache: FileCache;
  enabledSubjects: readonly Subject[];
  observer?: PipelineObserver;
}

export function assertUniqueTopics(topics: readonly { id: string }[]): void {
  if (new Set(topics.map((t) => t.id)).size !== topics.length)
    throw badRequest('Aynı konu iki kez gönderildi.');
}

export const newId = (prefix: string) => `${prefix}-${randomBytes(8).toString('hex')}`;
export const nowSeconds = () => Math.floor(Date.now() / 1000);

export function assertSubjects(deps: ServiceDeps, subjects: readonly Subject[]): void {
  if (!subjects.every((s) => deps.enabledSubjects.includes(s)))
    throw badRequest('Bu ders şu anda açık değil.');
}

/** `safeTitle` rakama izin verir; telefon/kimlik numarası gibi kalıplar LLM'e gitmeden burada durur. */
export function assertCleanTitles(titles: readonly string[]): void {
  if (titles.some((t) => findUnsafe(t) !== null)) throw badRequest('Konu başlığı kabul edilmedi.');
}
