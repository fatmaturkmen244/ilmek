// E-02/E-03/E-04: devir özeti ve öğretmen eylemleri, saf mantık. Sunucuya yalnızca yapılandırılmış,
// kimliksiz alanlar gider (alias, note, id, tarih, rota YOK).
import {
  bump,
  HandoffSummaryRequestSchema,
  LIMITS,
  reviseHandoff,
  signDefter,
  type HandoffSummaryRequest,
  type NoteTag,
  type TopicState,
  type YolDefteriV1,
} from '@ilmek/shared';
import { NOTE_TAG_TEXT } from './labels';

const SAFE_CHARS = /[^\p{L}\p{N} .,\-()/:%]/gu;

/** Konu başlığını sunucu şemasının izin verdiği karakterlere indirger; boş kalırsa null. */
function cleanTitle(t: string): string | null {
  const s = t.replace(SAFE_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, LIMITS.topicTitleMax);
  return s === '' ? null : s;
}

function titles(d: YolDefteriV1, state: TopicState, max: number): string[] {
  return d.topics
    .filter((t) => t.state === state)
    .sort((a, b) => b.confidence - a.confidence || b.at - a.at)
    .map((t) => cleanTitle(t.title))
    .filter((t): t is string => t !== null)
    .slice(0, max);
}

/** E-03: /api/ai/handoff-summary isteği. alias, note, id, tarih ve rota ASLA girmez. */
export function toSummaryRequest(d: YolDefteriV1): HandoffSummaryRequest {
  return HandoffSummaryRequestSchema.parse({
    grade: d.grade,
    subjects: d.subjects,
    strengths: titles(d, 'mastered', LIMITS.strengthsMax),
    support: titles(d, 'needs_support', LIMITS.supportMax),
    prefs: { format: d.prefs.format },
    phase: d.trip.phase,
    tags: d.noteTags,
  });
}

function fit(s: string): string {
  const max = LIMITS.handoffLineMax;
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** E-03 yedeği: kural tabanlı şablon özet (çevrimdışı / YZ kapalı / hata). Tam 2 satır, ≤140. */
export function templateSummary(d: YolDefteriV1): [string, string] {
  const strengths = titles(d, 'mastered', 2);
  const support = titles(d, 'needs_support', 2);
  const parts: string[] = [];
  if (strengths.length) parts.push(`Güçlü: ${strengths.join(', ')}.`);
  if (support.length) parts.push(`Öncelik: ${support.join(', ')}.`);
  const line1 = parts.length ? parts.join(' ') : 'Henüz yeterli ölçüm yok.';

  const hints = d.noteTags.slice(0, 3).map((t) => NOTE_TAG_TEXT[t].toLowerCase());
  const fmt = { visual: 'görsel', example: 'örnekli', steps: 'adım adım' }[d.prefs.format];
  const line2 = hints.length
    ? `İpucu: ${hints.join('; ')}.`
    : `İpucu: ${fmt} anlatım tercih ediyor.`;
  return [fit(line1), fit(line2)];
}

export const lineProblem = (lines: [string, string]): string | null => {
  for (const l of lines) {
    if (l.trim() === '') return 'İki satır da dolu olmalı.';
    if (l.length > LIMITS.handoffLineMax)
      return `Her satır en çok ${LIMITS.handoffLineMax} karakter olmalı.`;
  }
  return null;
};

/** Taslağı kaydeder: durum 'draft', eski imza/onay düşer, rev artar. */
export function saveSummaryDraft(
  d: YolDefteriV1,
  lines: [string, string],
  origin: 'ai' | 'template' | 'teacher_edit',
  now?: number,
): YolDefteriV1 {
  const revised = reviseHandoff(d, { lines });
  return bump({ ...revised, handoff: { ...revised.handoff, origin } }, now);
}

/**
 * E-04: onayla ve imzala. Önce bump, sonra imza (signedAt >= updatedAt, ilerleme sayılmaz).
 * Satırlar geçersizse hata fırlatır.
 */
export async function approveAndSign(
  d: YolDefteriV1,
  key: { pair: CryptoKeyPair; kid: string },
  now: number = Math.floor(Date.now() / 1000),
): Promise<YolDefteriV1> {
  const problem = lineProblem(d.handoff.lines);
  if (problem) throw new Error('INVALID_SUMMARY');
  const approved = bump(
    { ...d, handoff: { ...d.handoff, status: 'approved', approvedAt: now } },
    now,
  );
  return signDefter(approved, key.pair, key.kid, now);
}

/** E-02: konu durumunu öğretmen düzeltir (kaynak teacher). Güven 0.8 = VARSAYIM (öğretmen kararı). */
export function setTopicState(
  d: YolDefteriV1,
  topicId: string,
  state: TopicState,
  now: number = Math.floor(Date.now() / 1000),
): YolDefteriV1 {
  if (!d.topics.some((t) => t.id === topicId)) return d;
  return bump(
    {
      ...d,
      topics: d.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              state,
              confidence: state === 'not_measured' ? 0 : 0.8,
              evidenceCount: Math.min(LIMITS.evidenceMax, t.evidenceCount + 1),
              source: 'teacher' as const,
              at: now,
            }
          : t,
      ),
    },
    now,
  );
}

/** E-02: etiketler imzalı bloktadır, değişince onay düşer (reviseHandoff). */
export function setTags(d: YolDefteriV1, tags: NoteTag[], now?: number): YolDefteriV1 {
  // Özet henüz yoksa durum 'none' kalır, yalnızca etiketler değişir.
  if (d.handoff.status === 'none') return bump({ ...d, noteTags: tags }, now);
  return bump(reviseHandoff(d, { noteTags: tags }), now);
}

/** E-02: not ≤120 kr, imza dışı, QR'a varsayılan girmez, YZ'ye asla gitmez. */
export function setNote(d: YolDefteriV1, note: string, now?: number): YolDefteriV1 {
  const n = note.trim().slice(0, LIMITS.noteMax);
  const next = { ...d };
  if (n === '') delete next.note;
  else next.note = n;
  return bump(next, now);
}
