/**
 * B-07: toplu üretim ve kalite raporu.
 * Kullanım: tsx apps/api/tools/eval/run.ts [--grades 1,5,8] [--subjects matematik] [--topics 3]
 *           [--out docs/AI-KALITE-RAPORU.md] [--price-in X --price-out Y]  (fiyat: 1 milyon token başına)
 * AI_MODE=live ve anahtar yoksa mock ile çalışır ve raporu GEÇERSİZ diye işaretler.
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Subject } from '@ilmek/shared';
import { FileCache } from '../../src/ai/cache/file-cache.js';
import { type RejectSample, type RunResult, renderReport } from '../../src/ai/eval/report.js';
import { createLlmPair } from '../../src/ai/llm/index.js';
import { getCurriculumMap } from '../../src/ai/services/curriculum-map.js';
import type { ServiceDeps } from '../../src/ai/services/deps.js';
import { getDiagnosticKit } from '../../src/ai/services/diagnostic-kit.js';
import { getTaskPack } from '../../src/ai/services/task-pack.js';
import { loadConfig } from '../../src/config.js';
import { HttpError } from '../../src/middleware.js';

const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const FORMATS = ['visual', 'example', 'steps'] as const;
const PHASES = ['before', 'road', 'return'] as const;
const STATES = ['needs_support', 'in_progress', 'mastered'] as const;

const { values: args } = parseArgs({
  options: {
    grades: { type: 'string', default: '1,2,3,4,5,6,7,8' },
    subjects: { type: 'string' },
    topics: { type: 'string', default: '3' },
    out: { type: 'string', default: 'docs/AI-KALITE-RAPORU.md' },
    'price-in': { type: 'string' },
    'price-out': { type: 'string' },
  },
});

const env = loadConfig();
const { provider, apiKey, model, verifierModel } = env.llm;
const valid = env.aiMode === 'live' && Boolean(provider && apiKey && model);
const config = valid ? env : { ...env, aiMode: 'mock' as const };

const grades = args.grades.split(',').map(Number);
const topicCount = Number(args.topics);
// --subjects, henüz açılmamış bir dersi (Fen) ölçmek için ENABLED_SUBJECTS'i aşabilir; sunucuyu etkilemez.
const subjects = args.subjects
  ? (['matematik', 'turkce', 'fen'] satisfies Subject[]).filter((s) =>
      args.subjects!.split(',').includes(s),
    )
  : config.enabledSubjects;
if (
  grades.some((g) => !Number.isInteger(g) || g < 1 || g > 8) ||
  !(topicCount >= 1 && topicCount <= 6) ||
  subjects.length === 0
) {
  console.error('Geçersiz seçenek: sınıf 1-8, konu 1-6, ders matematik|turkce|fen olmalı.');
  process.exit(1);
}

const startedAt = new Date();
const usage = { inputTokens: 0, outputTokens: 0 };
const runs: RunResult[] = [];
const rejects: RejectSample[] = [];
// Boş geçici önbellek: ölçüm eski paketlerden etkilenmesin.
const cacheDir = await mkdtemp(path.join(tmpdir(), 'ilmek-eval-'));

try {
  const llm = createLlmPair(config, (u) => {
    usage.inputTokens += u.inputTokens;
    usage.outputTokens += u.outputTokens;
  });
  const cache = new FileCache(cacheDir, config.aiMode);

  for (const subject of subjects) {
    for (const grade of grades) {
      const measure = async <T>(
        kind: RunResult['kind'],
        fn: (deps: ServiceDeps) => Promise<T>,
      ): Promise<T | null> => {
        const run: RunResult = { grade, subject, kind, ok: false, accepted: 0, rejected: 0, ms: 0 };
        runs.push(run);
        const t0 = performance.now();
        try {
          const out = await fn({
            llm,
            cache,
            enabledSubjects: subjects,
            observer: {
              onAccept: () => run.accepted++,
              onReject: (_ref, reason, raw) => {
                run.rejected++;
                rejects.push({ grade, subject, kind, reason, raw });
              },
            },
          });
          run.ok = true;
          return out;
        } catch (err) {
          run.error =
            err instanceof HttpError ? err.code : err instanceof Error ? err.name : 'bilinmiyor';
          return null;
        } finally {
          run.ms = performance.now() - t0;
          console.log(`${subject} ${grade}. sınıf ${kind}: ${run.ok ? 'tamam' : run.error}`);
        }
      };

      const map = await measure('map', (d) => getCurriculumMap(d, { grade, subject }));
      if (!map) continue;
      const step = Math.max(1, Math.floor(map.topics.length / topicCount));
      const topics = map.topics.filter((_, i) => i % step === 0).slice(0, topicCount);
      const format = FORMATS[grade % 3]!;
      await measure('kit', (d) =>
        getDiagnosticKit(d, {
          grade,
          subject,
          topics: topics.map(({ id, title }) => ({ id, title })),
          prefs: { format },
        }),
      );
      await measure('pack', (d) =>
        getTaskPack(d, {
          grade,
          subject,
          phase: PHASES[grade % 3]!,
          topics: topics.map(({ id, title }, i) => ({
            id,
            title,
            state: STATES[i % 3]!,
            confidence: 0.55,
          })),
          prefs: { format, extraTime: grade % 2 === 0 },
          recent: [],
        }),
      );
    }
  }
} finally {
  await rm(cacheDir, { recursive: true, force: true });
}

const price =
  args['price-in'] && args['price-out']
    ? { input: Number(args['price-in']), output: Number(args['price-out']) }
    : undefined;
const out = path.resolve(REPO_ROOT, args.out);
await mkdir(path.dirname(out), { recursive: true });
await writeFile(
  out,
  renderReport({
    valid,
    provider: provider || '-',
    model: model || '-',
    verifierModel: verifierModel || model || '-',
    startedAt,
    runs,
    rejects,
    usage,
    ...(price ? { price } : {}),
  }),
  'utf8',
);
console.log(`Rapor: ${out}${valid ? '' : '  (mock ile üretildi, GEÇERSİZ)'}`);
