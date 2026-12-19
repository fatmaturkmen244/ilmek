import type { RejectReason } from '../verify/question.js';

export interface RunResult {
  grade: number;
  subject: string;
  kind: 'map' | 'kit' | 'pack';
  ok: boolean;
  error?: string;
  accepted: number;
  rejected: number;
  ms: number;
}

export interface RejectSample {
  grade: number;
  subject: string;
  kind: string;
  reason: RejectReason;
  raw: unknown;
}

export interface ReportInput {
  valid: boolean;
  provider: string;
  model: string;
  verifierModel: string;
  startedAt: Date;
  runs: RunResult[];
  rejects: RejectSample[];
  usage: { inputTokens: number; outputTokens: number };
  price?: { input: number; output: number };
}

const pct = (a: number, b: number) =>
  b === 0 ? '-' : `%${((100 * a) / b).toFixed(1).replace('.', ',')}`;
const clip = (v: unknown) => (JSON.stringify(v) ?? '').replaceAll('`', "'").slice(0, 600);

export function renderReport(r: ReportInput): string {
  const sum = (runs: RunResult[], key: 'accepted' | 'rejected' | 'ms') =>
    runs.reduce((s, x) => s + x[key], 0);
  const groups = new Map<string, RunResult[]>();
  for (const run of r.runs) {
    const key = `${run.subject} | ${run.grade} | ${run.kind}`;
    groups.set(key, [...(groups.get(key) ?? []), run]);
  }
  const reasons = new Map<string, number>();
  for (const x of r.rejects) reasons.set(x.reason, (reasons.get(x.reason) ?? 0) + 1);

  const lines = ['# YZ Kalite Raporu (B-07)', ''];
  if (!r.valid) {
    lines.push(
      '> **GEÇERSİZ: mock ile üretildi.** Gerçek bir model kullanılmadı. Buradaki oranlar kalite göstermez, sunumda kullanılamaz;',
      '> yalnızca betiğin çalıştığını gösterir.',
      '',
    );
  }
  const items = sum(r.runs, 'accepted') + sum(r.runs, 'rejected');
  lines.push(
    `- Tarih: ${r.startedAt.toISOString()}`,
    `- Üretici: ${r.valid ? `${r.provider} / ${r.model}` : 'mock'}`,
    `- Çözücü ve denetçi: ${r.valid ? r.verifierModel : 'mock'}`,
    `- Tamamlanan istek: ${r.runs.filter((x) => x.ok).length} / ${r.runs.length}`,
    `- Doğrulamayı geçen öğe: ${sum(r.runs, 'accepted')} / ${items} (${pct(sum(r.runs, 'accepted'), items)})`,
    `- İstek başına ortalama süre: ${r.runs.length ? Math.round(sum(r.runs, 'ms') / r.runs.length) : 0} ms`,
    `- Token: ${r.usage.inputTokens} girdi, ${r.usage.outputTokens} çıktı`,
    r.price
      ? `- Tahmini maliyet: ${((r.usage.inputTokens * r.price.input + r.usage.outputTokens * r.price.output) / 1e6).toFixed(4)} (komutta verilen birim fiyatlarla)`
      : '- Tahmini maliyet: hesaplanmadı (`--price-in` ve `--price-out` verilmedi)',
    '',
    'Öğe oranı, yeniden üretimler dahil tüm denemeleri sayar. Konu haritasında öğe sayılmaz.',
    '',
    '## Sınıf ve derse göre',
    '',
    '| Ders | Sınıf | Tür | Tamamlanan istek | Geçen öğe | Oran | Ort. süre |',
    '|---|---|---|---|---|---|---|',
  );
  for (const [key, runs] of groups) {
    const a = sum(runs, 'accepted');
    const total = a + sum(runs, 'rejected');
    lines.push(
      `| ${key} | ${runs.filter((x) => x.ok).length}/${runs.length} | ${a}/${total} | ${pct(a, total)} | ${Math.round(sum(runs, 'ms') / runs.length)} ms |`,
    );
  }

  lines.push('', '## Ret nedenleri', '');
  if (reasons.size === 0) lines.push('Ret yok.');
  else {
    lines.push('| Neden | Sayı | Pay |', '|---|---|---|');
    for (const [reason, n] of [...reasons].sort((a, b) => b[1] - a[1])) {
      lines.push(`| ${reason} | ${n} | ${pct(n, r.rejects.length)} |`);
    }
  }

  lines.push(
    '',
    '## Reddedilen öğe örnekleri',
    '',
    'Bunlar elendi, çocuğa gösterilmez. Neden başına en çok 2 örnek.',
    '',
  );
  for (const reason of reasons.keys()) {
    for (const x of r.rejects.filter((y) => y.reason === reason).slice(0, 2)) {
      lines.push(
        `- **${reason}** (${x.subject}, ${x.grade}. sınıf, ${x.kind}): \`${clip(x.raw)}\``,
      );
    }
  }

  const failed = r.runs.filter((x) => !x.ok);
  if (failed.length > 0) {
    lines.push('', '## Tamamlanamayan istekler', '');
    for (const x of failed) lines.push(`- ${x.subject}, ${x.grade}. sınıf, ${x.kind}: ${x.error}`);
  }

  lines.push(
    '',
    '## Sınırlar',
    '',
    '- Oranlar otomatik hattın ne kadar elediğini gösterir; geçen öğelerin hatasız olduğunu kanıtlamaz.',
    '- Üretici ve çözücü aynı yanılgıyı paylaşabilir. Farklı model kullanmak bu riski azaltır, kaldırmaz.',
    '- MEB kazanımlarıyla uyum ölçülmedi. Sahada kullanımdan önce bağımsız pedagojik inceleme gerekir.',
    '',
  );
  return lines.join('\n');
}
