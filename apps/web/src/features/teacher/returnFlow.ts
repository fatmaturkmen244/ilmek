// E-06: dönüş toparlama için saf yardımcılar.
import { LIMITS, type Subject, type TopicEntry } from '@ilmek/shared';

export const RETURN_DIAG_TOPICS_MAX = 4;

/** Dönüş teşhisi: seçilen dersten en çok 4 konu; önce destek gereken, sonra ölçülmemiş, sonra devam eden. */
export function pickReturnTopics(topics: TopicEntry[], subject: Subject): TopicEntry[] {
  const rank: Record<TopicEntry['state'], number> = {
    needs_support: 0,
    not_measured: 1,
    in_progress: 2,
    mastered: 3,
  };
  return topics
    .filter((t) => t.subject === subject)
    .sort((a, b) => rank[a.state] - rank[b.state] || b.at - a.at)
    .slice(0, RETURN_DIAG_TOPICS_MAX);
}

/** Köprü paketi konuları: seçilen dersten en çok 12 konu (sunucu sınırı). */
export function packTopics(topics: TopicEntry[], subject: Subject): TopicEntry[] {
  return topics.filter((t) => t.subject === subject).slice(0, LIMITS.taskPackTopicsMax);
}

/** Yoldaki gün sayısı (0..366); tarih yoksa undefined. */
export function daysAway(leftAt?: number, returnedAt?: number): number | undefined {
  if (!leftAt || !returnedAt) return undefined;
  return Math.min(366, Math.floor(Math.max(0, returnedAt - leftAt) / 86400));
}
