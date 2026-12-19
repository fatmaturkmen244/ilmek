import { describe, expect, it } from 'vitest';
import { renderReport, type ReportInput } from './report.js';

const base: ReportInput = {
  valid: true,
  provider: 'gemini',
  model: 'm1',
  verifierModel: 'm2',
  startedAt: new Date(0),
  runs: [
    { grade: 3, subject: 'matematik', kind: 'kit', ok: true, accepted: 6, rejected: 2, ms: 100 },
    {
      grade: 4,
      subject: 'matematik',
      kind: 'kit',
      ok: false,
      error: 'VERIFICATION_FAILED',
      accepted: 0,
      rejected: 2,
      ms: 300,
    },
  ],
  rejects: [
    { grade: 3, subject: 'matematik', kind: 'kit', reason: 'recompute', raw: { stem: 'x' } },
  ],
  usage: { inputTokens: 1_000_000, outputTokens: 500_000 },
};

describe('rapor', () => {
  it('oran, neden ve başarısız istekleri yazar', () => {
    const md = renderReport({ ...base, price: { input: 2, output: 4 } });
    expect(md).toContain('6 / 10 (%60,0)');
    expect(md).toContain('| recompute | 1 | %100,0 |');
    expect(md).toContain('VERIFICATION_FAILED');
    expect(md).toContain('4.0000');
    expect(md).not.toContain('GEÇERSİZ');
  });
  it('mock raporu geçersiz damgası taşır ve model adı iddia etmez', () => {
    const md = renderReport({ ...base, valid: false });
    expect(md).toContain('GEÇERSİZ: mock ile üretildi');
    expect(md).not.toContain('m1');
  });
});
