import { z } from 'zod';
import type { GenerateJsonArgs, LlmClient } from './types.js';

/**
 * YALNIZCA test/geliştirme. Belirlenimcidir, ağ kullanmaz; ürettiği metinler "TEST" ile başlar.
 * Gerçek hatta girer: çözücü rolünde anahtarı bilmeden, soruyu ayrıştırarak cevap verir.
 */
export class MockLlmClient implements LlmClient {
  async generateJson<T>(args: GenerateJsonArgs<T>): Promise<T> {
    const handler = HANDLERS[args.schemaName];
    if (!handler) throw new Error(`mock: bilinmeyen şema ${args.schemaName}`);
    return args.zod.parse(handler(JSON.parse(args.user)));
  }
}

const slotInput = z.object({
  subjectName: z.string(),
  slots: z.array(
    z.object({ ref: z.string(), topicTitle: z.string(), stepCount: z.number().optional() }),
  ),
});

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h;
}

function question(ref: string, math: boolean) {
  const h = hash(ref);
  const a = 2 + (h % 40);
  const b = 2 + ((h >>> 8) % 40);
  if (math) {
    return {
      passage: null,
      stem: `TEST: ${a} + ${b} kaçtır?`,
      options: [`${a + b}`, `${a + b + 1}`, `${a + b + 2}`],
      correctIndex: 0,
      explainShort: `TEST: ${a} + ${b} = ${a + b} olur.`,
      calc: `${a} + ${b}`,
    };
  }
  return {
    passage: `TEST metni ${a}-${b}. Kutuda ${a} kalem var.`,
    stem: 'TEST: Kutuda kaç kalem var?',
    options: [`${a} kalem`, `${a + 1} kalem`, `${a + 2} kalem`],
    correctIndex: 0,
    explainShort: 'TEST: Metin bunu söylüyor.',
    calc: null,
  };
}

const HANDLERS: Record<string, (input: unknown) => unknown> = {
  curriculum_map: () => ({
    topics: Array.from({ length: 10 }, (_, i) => ({
      key: `t${i + 1}`,
      title: `TEST Konu ${i + 1}`,
      prereq: i > 0 ? [`t${i}`] : [],
    })),
  }),

  diagnostic_kit: (input) => {
    const { slots, subjectName } = slotInput.parse(input);
    return {
      items: slots.map(({ ref }) => ({ ref, ...question(ref, subjectName === 'Matematik') })),
    };
  },

  task_pack: (input) => {
    const { slots, subjectName } = slotInput.parse(input);
    return {
      tasks: slots.map(({ ref, stepCount = 2 }) => {
        const { passage, ...check } = question(ref, subjectName === 'Matematik');
        return {
          ref,
          title: 'TEST görevi',
          steps: Array.from({ length: stepCount }, (_, i) => ({
            kind: i === 0 ? 'example' : 'practice',
            text: 'TEST: 1) ●● say. 2) Deftere yaz.',
            passage: i === 0 ? passage : null,
          })),
          check,
        };
      }),
    };
  },

  handoff_summary: (input) => {
    const { support } = z.object({ support: z.array(z.string()) }).parse(input);
    return {
      lines: [`TEST: Öncelikli destek: ${support[0] ?? 'yok'}.`, 'TEST: Kısa görevler uygun.'],
    };
  },

  solver: (input) => {
    const { questions } = z
      .object({
        questions: z.array(
          z.object({
            ref: z.string(),
            stem: z.string(),
            options: z.array(z.string()),
            passages: z.array(z.string()),
          }),
        ),
      })
      .parse(input);
    return {
      answers: questions.map(({ ref, stem, options, passages }) => {
        const sum = /(\d+) \+ (\d+)/.exec(stem);
        const hits = options.map((o) =>
          sum ? Number(o) === Number(sum[1]) + Number(sum[2]) : passages.some((p) => p.includes(o)),
        );
        return {
          ref,
          choice: hits.indexOf(true),
          correctCount: hits.filter(Boolean).length,
          fromPassage: !sum,
        };
      }),
    };
  },

  reviewer: (input) => {
    const { texts } = z.object({ texts: z.array(z.object({ ref: z.string() })) }).parse(input);
    return {
      reviews: texts.map(({ ref }) => ({
        ref,
        stigma: false,
        childLabor: false,
        unsafe: false,
        personalData: false,
        wrongContent: false,
      })),
    };
  },
};
