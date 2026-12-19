// Yalnızca test fixture'ı (KR-1): arayüze girmez, gerçek çocuk verisi değildir.
import type { DiagItem, DiagKit } from '../api/content.js';
import type { TopicEntry, TopicState, YolDefteriV1 } from '../defter/schema.js';

export const T0 = 1_760_000_000;

export function topic(id: string, state: TopicState, over: Partial<TopicEntry> = {}): TopicEntry {
  return {
    id,
    title: `Konu ${id}`,
    subject: 'matematik',
    state,
    confidence: 0.5,
    evidenceCount: 1,
    source: 'diagnosis',
    at: T0,
    ...over,
  };
}

export function makeDefter(over: Partial<YolDefteriV1> = {}): YolDefteriV1 {
  return {
    v: 1,
    id: 'fx0000000000aa',
    alias: 'fixture',
    grade: 4,
    subjects: ['matematik'],
    prefs: { format: 'visual', tts: true, extraTime: false },
    topics: [
      topic('m4-kesir', 'needs_support'),
      topic('m4-carpma', 'in_progress', { confidence: 0.55 }),
      topic('m4-toplama', 'mastered', { confidence: 0.65 }),
    ],
    tasks: {
      total: 2,
      recent: [{ taskId: 't1', topicId: 'm4-kesir', result: 'partial', at: T0 + 10 }],
    },
    trip: { phase: 'road', leftAt: T0 - 100, routeCodes: ['63', '01'] },
    handoff: {
      lines: ['Toplamada güçlü.', 'Görsel anlatım iyi gelir.'],
      status: 'none',
      origin: 'template',
    },
    noteTags: ['gorsel_iyi'],
    rev: 3,
    parentRev: 2,
    updatedAt: T0 + 50,
    ...over,
  };
}

/** Typical full defter: 12 topics, 8 recent tasks, approved handoff. */
export function typicalDefter(): YolDefteriV1 {
  const states: TopicState[] = ['mastered', 'in_progress', 'needs_support', 'not_measured'];
  return makeDefter({
    subjects: ['matematik', 'turkce'],
    topics: Array.from({ length: 12 }, (_, i) =>
      topic(`m4-konu-${i}`, states[i % 4] as TopicState, {
        title: `Dördüncü sınıf konu başlığı ${i}`,
        subject: i % 2 ? 'turkce' : 'matematik',
        confidence: 0.55,
        at: T0 + i,
      }),
    ),
    tasks: {
      total: 20,
      recent: Array.from({ length: 8 }, (_, i) => ({
        taskId: `task-${i}`,
        topicId: `m4-konu-${i}`,
        result: 'ok' as const,
        at: T0 + 20 + i,
      })),
    },
    handoff: {
      lines: [
        'Toplama ve okuma anlamada güçlü, kesirlerde desteğe ihtiyaç duyuyor.',
        'Görsel ve kısa adımlı anlatımla daha rahat ilerliyor, ek süre iyi gelir.',
      ],
      status: 'draft',
      origin: 'ai',
    },
    noteTags: ['gorsel_iyi', 'kisa_gorev', 'ek_sure'],
  });
}

export function item(
  topicId: string,
  level: 'medium' | 'easy',
  correctIndex: 0 | 1 | 2 = 0,
): DiagItem {
  return {
    itemId: `${topicId}-${level}`,
    topicId,
    level,
    stem: 'Soru?',
    options: ['a', 'b', 'c'],
    correctIndex,
    explainShort: '',
    verification: { checks: ['schema'], solverAgrees: true },
  };
}

export function kit(items: DiagItem[]): DiagKit {
  return {
    kitId: 'k1',
    grade: 4,
    subject: 'matematik',
    items,
    reviewStatus: 'auto_verified',
    generatedAt: T0,
  };
}
