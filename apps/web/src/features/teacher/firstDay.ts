// A-03: İlk Gün Kartı verisi. Önce güçlü yönler, sonra desteğe ihtiyaç duyulan en çok 2 konu.
import type { NoteTag, TopicEntry, YolDefteriV1 } from '@ilmek/shared';

export interface FirstDayData {
  /** Devir özeti satırları; özet yoksa boş. */
  summary: { lines: string[]; status: YolDefteriV1['handoff']['status'] };
  strengths: TopicEntry[];
  support: TopicEntry[];
  tags: NoteTag[];
  note?: string;
  grade: number;
  subjects: YolDefteriV1['subjects'];
  phase: YolDefteriV1['trip']['phase'];
}

export function buildFirstDay(d: YolDefteriV1): FirstDayData {
  const strengths = d.topics
    .filter((t) => t.state === 'mastered')
    .sort((a, b) => b.confidence - a.confidence || b.at - a.at)
    .slice(0, 3);
  // Destek: önce güveni yüksek olan (kesin ihtiyaç), sonra yeni olan.
  const support = d.topics
    .filter((t) => t.state === 'needs_support')
    .sort((a, b) => b.confidence - a.confidence || b.at - a.at)
    .slice(0, 2);
  const lines = d.handoff.status === 'none' ? [] : d.handoff.lines.filter((l) => l.trim() !== '');
  return {
    summary: { lines, status: d.handoff.status },
    strengths,
    support,
    tags: d.noteTags,
    ...(d.note ? { note: d.note } : {}),
    grade: d.grade,
    subjects: d.subjects,
    phase: d.trip.phase,
  };
}
