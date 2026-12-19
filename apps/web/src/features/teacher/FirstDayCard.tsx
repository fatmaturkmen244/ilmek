import type { VerifyStatus, YolDefteriV1 } from '@ilmek/shared';
import { buildFirstDay } from './firstDay';
import { NOTE_TAG_TEXT, PHASE_TEXT, SUBJECT_TEXT } from './labels';
import { StatusBadge } from '../../ui';

/** A-03: İlk Gün Kartı. Önce güçlü yönler; 10 saniyede okunacak sade düzen. */
export function FirstDayCard({
  defter,
  verifyStatus,
}: {
  defter: YolDefteriV1;
  /** Okunan kodun doğrulama sonucu; verilirse onay etiketi buna göre yazılır. */
  verifyStatus?: VerifyStatus;
}) {
  const f = buildFirstDay(defter);
  return (
    <article
      data-testid="first-day-card"
      aria-label="İlk Gün Kartı"
      className="space-y-5 rounded-xl border-2 border-slate-400 p-5"
    >
      <header>
        <h2 className="text-2xl font-bold">İlk Gün Kartı</h2>
        <p className="text-lg text-slate-800">
          {f.grade}. sınıf · {f.subjects.map((s) => SUBJECT_TEXT[s]).join(', ')} ·{' '}
          {PHASE_TEXT[f.phase]}
        </p>
      </header>

      <section aria-label="Devir özeti">
        <h3 className="text-xl font-bold">Devir özeti</h3>
        {f.summary.lines.length > 0 ? (
          <>
            {f.summary.lines.map((l, i) => (
              <p key={i} className="text-xl">
                {l}
              </p>
            ))}
            <p className="mt-1 text-base text-slate-700">
              {approvalLabel(f.summary.status, verifyStatus)}
            </p>
          </>
        ) : (
          <p className="text-lg text-slate-700">Bu defterde devir özeti yok.</p>
        )}
      </section>

      <section aria-label="Güçlü yönler">
        <h3 className="text-xl font-bold">Güçlü yönler</h3>
        {f.strengths.length > 0 ? (
          <ul className="space-y-1">
            {f.strengths.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 text-lg">
                <StatusBadge state={t.state} /> {t.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lg text-slate-700">Henüz kazanılmış konu görünmüyor.</p>
        )}
      </section>

      <section aria-label="Destek gereken konular">
        <h3 className="text-xl font-bold">Birlikte güçlendirilecek konular</h3>
        {f.support.length > 0 ? (
          <ul className="space-y-1">
            {f.support.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 text-lg">
                <StatusBadge state={t.state} /> {t.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lg text-slate-700">Belirgin bir destek ihtiyacı görünmüyor.</p>
        )}
      </section>

      <section aria-label="Tercihler ve ipuçları">
        <h3 className="text-xl font-bold">Öğrenme ipuçları</h3>
        {f.tags.length > 0 ? (
          <ul className="list-inside list-disc text-lg">
            {f.tags.map((t) => (
              <li key={t}>{NOTE_TAG_TEXT[t]}</li>
            ))}
          </ul>
        ) : (
          <p className="text-lg text-slate-700">Ek ipucu yok.</p>
        )}
        {f.note && (
          <p className="mt-2 text-lg">
            <strong>Önceki öğretmenin notu:</strong> {f.note}
          </p>
        )}
      </section>
    </article>
  );
}

/** İmza geçersizse içerik "onaylı" gösterilmez; bant ile kart birbirini yalanlamasın. */
export function approvalLabel(handoffStatus: string, verify?: VerifyStatus): string {
  if (verify === 'signature_invalid') return 'Onay doğrulanamadı';
  if (handoffStatus !== 'approved') return 'Onaysız taslak';
  if (verify === 'unsigned') return 'Onay işaretli ama imzasız';
  return 'Öğretmen onaylı';
}
