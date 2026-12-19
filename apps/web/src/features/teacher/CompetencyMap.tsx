import { useState } from 'react';
import type { Subject, TopicEntry, YolDefteriV1 } from '@ilmek/shared';
import { confidenceText, SUBJECT_TEXT } from './labels';
import { StateBadge } from './StateBadge';

type Filter = 'all' | 'support';

/** A-01: yetkinlik haritası kartı. Ders bazında konu satırı, durum rozeti ve güven göstergesi. */
export function CompetencyMap({
  defter,
  renderAction,
}: {
  defter: YolDefteriV1;
  /** E-02: satıra öğretmen eylemi (durum düzeltme) eklemek için. */
  renderAction?: (t: TopicEntry) => React.ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const topics = defter.topics.filter((t) =>
    filter === 'all' ? true : t.state === 'needs_support',
  );
  const subjects = [...new Set(topics.map((t) => t.subject))] as Subject[];

  return (
    <section aria-label="Yetkinlik haritası" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Yetkinlik haritası</h2>
        <div role="group" aria-label="Filtre" className="flex gap-2">
          {(
            [
              ['all', 'Tümü'],
              ['support', 'Destek gereken'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
              className={`min-h-[52px] rounded-lg border-2 border-blue-800 px-4 text-lg font-semibold ${filter === k ? 'bg-blue-800 text-white' : 'bg-white text-blue-900'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {topics.length === 0 && (
        <p className="text-lg text-slate-700">
          {filter === 'support' ? 'Destek gereken konu yok.' : 'Bu defterde henüz konu yok.'}
        </p>
      )}

      {subjects.map((s) => (
        <div key={s}>
          <h3 className="mb-2 text-xl font-bold">{SUBJECT_TEXT[s]}</h3>
          <ul className="space-y-2">
            {topics
              .filter((t) => t.subject === s)
              .map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                  <span className="min-w-0 flex-1 text-lg">{t.title}</span>
                  <StateBadge state={t.state} />
                  {t.state !== 'not_measured' && (
                    <span className="text-base text-slate-700">
                      Güven: {confidenceText(t.confidence)}
                    </span>
                  )}
                  {renderAction?.(t)}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
