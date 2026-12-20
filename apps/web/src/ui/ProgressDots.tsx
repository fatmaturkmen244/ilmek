// "İlmek Zinciri" ilerleme göstergesi: tamamlanan adımlar renkli halkalarla birbirine bağlanır.
export interface ProgressDotsProps {
  total: number;
  current: number; // 0-tabanlı indeks
  label?: string;
}

const CHAIN_COLORS = [
  'border-blue-600 bg-blue-100 text-blue-900',
  'border-emerald-600 bg-emerald-100 text-emerald-900',
  'border-amber-500 bg-amber-100 text-amber-950',
  'border-violet-600 bg-violet-100 text-violet-900',
  'border-pink-600 bg-pink-100 text-pink-900',
  'border-cyan-600 bg-cyan-100 text-cyan-900',
];

export function ProgressDots({ total, current, label }: ProgressDotsProps) {
  const safeTotal = Math.max(1, total);
  const clampedCurrent = Math.min(safeTotal - 1, Math.max(0, current));

  return (
    <div
      className="flex w-full flex-col items-center gap-1.5 overflow-hidden"
      role="progressbar"
      aria-valuenow={clampedCurrent + 1}
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-label={label ?? `Adım ${clampedCurrent + 1} / ${safeTotal}`}
    >
      <div className="flex max-w-full flex-wrap items-center justify-center gap-y-1 px-1 py-1">
        {Array.from({ length: safeTotal }, (_, i) => {
          const isCurrent = i === clampedCurrent;
          const isDone = i < clampedCurrent;
          const ringColor = CHAIN_COLORS[i % CHAIN_COLORS.length] ?? CHAIN_COLORS[0];

          return (
            <div key={i} className="flex items-center">
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className={[
                    'h-1.5 w-3 rounded-full transition-colors duration-300',
                    isDone || isCurrent ? 'bg-emerald-500' : 'bg-slate-200',
                  ].join(' ')}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={[
                  'flex items-center justify-center rounded-full border-2 font-extrabold transition-all duration-300',
                  isCurrent
                    ? 'ilmek-active-knot h-7 w-7 border-blue-700 bg-blue-700 text-xs text-white'
                    : isDone
                      ? `h-6 w-6 text-[11px] ${ringColor}`
                      : 'h-5 w-5 border-slate-300 bg-white text-[10px] text-slate-400',
                ].join(' ')}
              >
                {isDone ? '✓' : isCurrent ? '★' : ''}
              </span>
            </div>
          );
        })}
      </div>
      <span className="text-xs font-extrabold text-slate-700">
        {clampedCurrent + 1} / {safeTotal}
      </span>
    </div>
  );
}
