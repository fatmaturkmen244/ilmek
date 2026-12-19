import { diffDefter, type YolDefteriV1 } from '@ilmek/shared';
import { StatusBadge } from '../../ui';
import { NOTE_TAG_TEXT } from './labels';

/** E-05: "Ayrıldığından beri" bandı. Baseline gönderen öğretmenin çıkış kaydıdır. */
export function DiffBand({
  baseline,
  current,
}: {
  baseline: YolDefteriV1 | null;
  current: YolDefteriV1;
}) {
  if (!baseline) {
    return (
      <section
        data-testid="diff-band"
        aria-label="Ayrıldığından beri"
        className="rounded-lg border-2 border-slate-400 bg-slate-50 p-4 text-lg"
      >
        Bu cihazda çıkış kaydı yok, bu yüzden &quot;ayrıldığından beri ne değişti&quot;
        gösterilemiyor.
      </section>
    );
  }
  const diff = diffDefter(baseline, current);
  const nothing =
    diff.tasksDone === 0 &&
    diff.improved.length === 0 &&
    diff.worsened.length === 0 &&
    diff.newTags.length === 0 &&
    !diff.summaryChanged;
  return (
    <section
      data-testid="diff-band"
      aria-label="Ayrıldığından beri"
      className="space-y-3 rounded-lg border-2 border-blue-700 bg-blue-50 p-4"
    >
      <h2 className="text-2xl font-bold">Ayrıldığından beri</h2>
      {nothing && <p className="text-lg">Kayıtlı bir değişiklik görünmüyor.</p>}
      {diff.tasksDone > 0 && (
        <p className="text-lg">
          <strong>{diff.tasksDone}</strong> görev tamamlandı.
        </p>
      )}
      {diff.improved.length > 0 && (
        <div>
          <h3 className="text-xl font-bold">İlerleyen konular</h3>
          <ul className="space-y-2">
            {diff.improved.map((c) => (
              <li key={c.topicId} className="flex flex-wrap items-center gap-2 text-lg">
                {c.title}: <StatusBadge state={c.from} /> <span aria-hidden="true">→</span>
                <span className="sr-only">şuna döndü</span>
                <StatusBadge state={c.to} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {diff.worsened.length > 0 && (
        <div>
          <h3 className="text-xl font-bold">Tekrar bakılacak konular</h3>
          <ul className="space-y-2">
            {diff.worsened.map((c) => (
              <li key={c.topicId} className="flex flex-wrap items-center gap-2 text-lg">
                {c.title}: <StatusBadge state={c.from} /> <span aria-hidden="true">→</span>
                <span className="sr-only">şuna döndü</span>
                <StatusBadge state={c.to} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {diff.newTags.length > 0 && (
        <p className="text-lg">
          Yeni ipuçları: {diff.newTags.map((t) => NOTE_TAG_TEXT[t]).join('; ')}.
        </p>
      )}
      {diff.summaryChanged && <p className="text-lg">Devir özeti güncellenmiş.</p>}
    </section>
  );
}
