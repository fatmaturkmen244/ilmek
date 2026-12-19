// Yalnızca test fixture'ı (KR-1): arayüze girmez, gerçek çocuk verisi değildir.
import {
  encodeDefter,
  generateSigningKey,
  signDefter,
  type TopicState,
  type YolDefteriV1,
} from '@ilmek/shared';

export const T0 = 1_760_000_000;

export function fixtureDefter(over: Partial<YolDefteriV1> = {}): YolDefteriV1 {
  const topic = (id: string, state: TopicState) => ({
    id,
    title: `Konu ${id}`,
    subject: 'matematik' as const,
    state,
    confidence: 0.55,
    evidenceCount: 1,
    source: 'diagnosis' as const,
    at: T0,
  });
  return {
    v: 1,
    id: 'fx0000000000aa',
    alias: 'fixture',
    grade: 4,
    subjects: ['matematik'],
    prefs: { format: 'visual', tts: true, extraTime: false },
    topics: [topic('k1', 'needs_support'), topic('k2', 'in_progress'), topic('k3', 'mastered')],
    tasks: { total: 1, recent: [] },
    trip: { phase: 'road', routeCodes: ['63'] },
    handoff: {
      lines: ['Toplamada güçlü.', 'Görsel anlatım iyi gelir.'],
      status: 'draft',
      origin: 'template',
    },
    noteTags: ['gorsel_iyi'],
    rev: 1,
    parentRev: 0,
    updatedAt: T0,
    ...over,
  };
}

/** Onaylı ve imzalı defter. */
export async function signedDefter(): Promise<YolDefteriV1> {
  const { pair, kid } = await generateSigningKey();
  const d = fixtureDefter({
    handoff: {
      lines: ['Toplamada güçlü.', 'Görsel anlatım iyi gelir.'],
      status: 'approved',
      origin: 'teacher_edit',
      approvedAt: T0,
    },
  });
  return signDefter(d, pair, kid, T0);
}

export async function codeOf(d: YolDefteriV1): Promise<string> {
  return encodeDefter(d).code;
}
