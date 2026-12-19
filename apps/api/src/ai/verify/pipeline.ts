import type { ItemVerification, Subject } from '@ilmek/shared';
import { verificationFailed } from '../errors.js';
import type { LlmPair } from '../llm/types.js';
import { type CheckName, type RejectReason, normalizeText } from './question.js';
import { type SolvableQuestion, review, solve } from './reviewers.js';

/** Deterministik denetimleri geçmiş aday. `build` ancak tüm hat geçilince çağrılır. */
export interface Candidate<T> {
  question: Omit<SolvableQuestion, 'ref'>;
  correctIndex: number;
  /** Çocuğun göreceği metnin tamamı */
  reviewText: string;
  checks: CheckName[];
  build(verification: ItemVerification): T;
}

export type CheckResult<T> =
  { ok: true; candidate: Candidate<T> } | { ok: false; reason: RejectReason };

export interface PipelineObserver {
  onAccept?(ref: string): void;
  onReject?(ref: string, reason: RejectReason, raw: unknown): void;
}

export interface SlotRequest {
  ref: string;
  /** Önceki turda reddedildiyse nedeni; üreticiye geri bildirim olarak gider */
  previousReject?: RejectReason;
  /** Aynı nedenin üretici için açıklaması */
  fix?: string;
}

export interface PipelineArgs<T> {
  llm: LlmPair;
  subject: Subject;
  refs: string[];
  generate(slots: SlotRequest[]): Promise<unknown[]>;
  check(ref: string, raw: unknown): CheckResult<T>;
  observer?: PipelineObserver | undefined;
  deadlineMs?: number;
  /**
   * Yeniden üretimler bitince kabul edilenlerin yeterli olup olmadığına karar verir (00 bölüm 6, madde 7).
   * Dönen ref'ler teslim edilir; `null` yetersiz demektir. Verilmezse tüm öğeler zorunludur.
   */
  selectSufficient?: (accepted: ReadonlySet<string>) => string[] | null;
  /** Loglarda görünecek kısa ad */
  label?: string;
}

/** Kısa kod tek başına modele bir şey anlatmaz; nasıl düzelteceği söylenir. */
const REJECT_HINTS: Record<RejectReason, string> = {
  missing: 'Bu ref için öğe gelmedi; mutlaka yaz.',
  schema: 'Alanlar eksik, fazla uzun veya yanlış türde; biçime birebir uy.',
  options: 'Seçenekler farklı olsun; "hepsi/hiçbiri" ve şık harfi kullanma.',
  recompute:
    'calc sonucu doğru seçenekle uyuşmadı veya calc yok. calc içinde sorudaki sayıları kullan; işlemle bulunmuyorsa seçenekleri sayı yerine sözcükle yaz.',
  equation: 'Metindeki bir eşitlik yanlış; her işlemi yeniden hesapla.',
  passage: 'Soru bir passage metnine dayanmalı.',
  safety_rule: 'Metinde yasak bir konu veya ifade var; başka bir günlük örnek seç.',
  readability: 'Cümleler çok uzun veya explainShort birden çok cümle; kısalt.',
  format: 'Adım sayısı veya istenen anlatım biçimi tutmadı.',
  wrong_drawing:
    'Şekil sayısı yazılan sayıyla uyuşmuyor; şekilleri tek tek say veya en çok 10 nesnelik küçük sayı seç.',
  unsolved_example: 'Örnek çözülmemiş ("= ?" var); örneği ara adımlarıyla ve sonucuyla tamamla.',
  answer_shown:
    'Kontrol sorusunun işlemi ve sonucu adımlarda aynen geçiyor; soruda farklı sayılar kullan.',
  duplicate: 'Aynı soru tekrarlandı; farklı sayılar ve bağlam kullan.',
  solver: 'Bağımsız çözücü başka cevap buldu; daha açık ve basit bir soru yaz.',
  solver_ambiguous: 'Birden çok seçenek doğru sayılabiliyor; çeldiricileri kesin yanlış yap.',
  solver_passage: 'Cevap metinden çıkmıyor; metinde açıkça geçsin.',
  review: 'İçerik denetiminden geçmedi; daha sade ve nötr bir örnek kullan.',
  wrong_content: 'Metinde yanlış bilgi veya bozuk Türkçe var; düzelt.',
};

const MAX_REGENERATIONS = 2;

/**
 * Her `ref` için bir öğe üretir ve 00 bölüm 6'daki hattan geçirir. Reddedilenler en çok 2 kez
 * yeniden üretilir; hâlâ yeterli doğrulanmış öğe yoksa VERIFICATION_FAILED fırlatır. Doğrulanmamış öğe
 * hiçbir durumda teslim edilmez.
 */
export async function runPipeline<T>(args: PipelineArgs<T>): Promise<T[]> {
  const { llm, subject, refs, observer } = args;
  const accepted = new Map<string, T>();
  const acceptedStems = new Set<string>();
  const lastReject = new Map<string, RejectReason>();
  const deadline = Date.now() + (args.deadlineMs ?? 300_000);

  for (let round = 0; round <= MAX_REGENERATIONS && Date.now() < deadline; round++) {
    const open = refs.filter((r) => !accepted.has(r));
    if (open.length === 0) break;

    const roundRejects: RejectReason[] = [];
    const raws = await args.generate(
      open.map((ref) => {
        const previousReject = lastReject.get(ref);
        return previousReject
          ? { ref, previousReject, fix: REJECT_HINTS[previousReject] }
          : { ref };
      }),
    );
    const byRef = new Map<string, unknown>();
    for (const raw of raws) {
      const ref = (raw as { ref?: unknown } | null)?.ref;
      if (typeof ref === 'string' && !byRef.has(ref)) byRef.set(ref, raw);
    }

    const reject = (ref: string, reason: RejectReason) => {
      lastReject.set(ref, reason);
      roundRejects.push(reason);
      observer?.onReject?.(ref, reason, byRef.get(ref) ?? null);
    };

    const pending = new Map<string, Candidate<T>>();
    const stems = new Set(acceptedStems);
    for (const ref of open) {
      if (!byRef.has(ref)) {
        reject(ref, 'missing');
        continue;
      }
      const res = args.check(ref, byRef.get(ref));
      if (!res.ok) {
        reject(ref, res.reason);
        continue;
      }
      const stem = normalizeText(
        [...res.candidate.question.passages, res.candidate.question.stem].join(' '),
      );
      if (stems.has(stem)) {
        reject(ref, 'duplicate');
        continue;
      }
      stems.add(stem);
      pending.set(ref, res.candidate);
    }
    if (pending.size === 0) {
      logRejects(args.label, round, roundRejects);
      continue;
    }

    const entries = [...pending];
    const [unsolved, unsafe] = await Promise.all([
      solve(
        llm.verifier,
        subject,
        entries.map(([ref, c]) => ({ ref, ...c.question })),
        new Map(entries.map(([ref, c]) => [ref, c.correctIndex])),
      ),
      review(
        llm.verifier,
        entries.map(([ref, c]) => ({ ref, text: c.reviewText })),
      ),
    ]);

    for (const [ref, c] of entries) {
      const reason = unsafe.get(ref) ?? unsolved.get(ref);
      if (reason) {
        reject(ref, reason);
        continue;
      }
      const checks: CheckName[] = [...c.checks, 'solver'];
      if (subject !== 'matematik') checks.push('passage');
      checks.push('safety', 'readability');
      accepted.set(ref, c.build({ checks, solverAgrees: true }));
      acceptedStems.add(normalizeText([...c.question.passages, c.question.stem].join(' ')));
      observer?.onAccept?.(ref);
    }
    logRejects(args.label, round, roundRejects);
  }

  const selected = args.selectSufficient
    ? args.selectSufficient(new Set(accepted.keys()))
    : refs.every((r) => accepted.has(r))
      ? refs
      : null;
  if (!selected || selected.length === 0) throw verificationFailed();
  return selected.map((ref) => {
    const item = accepted.get(ref);
    if (item === undefined) throw verificationFailed();
    return item;
  });
}

/** Yalnızca neden adları ve sayıları; soru metni loglanmaz. */
function logRejects(label = 'öğe', round: number, reasons: RejectReason[]): void {
  if (reasons.length === 0) return;
  const counts = new Map<RejectReason, number>();
  for (const r of reasons) counts.set(r, (counts.get(r) ?? 0) + 1);
  const summary = [...counts].map(([r, n]) => `${r}×${n}`).join(', ');
  console.warn(`[ai] ${label}: tur ${round + 1}, elenen ${reasons.length} (${summary})`);
}
