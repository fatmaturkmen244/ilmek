export interface ProgressDotsProps {
  total: number;
  current: number; // 0-tabanlı indeks
  label?: string;
}

export function ProgressDots({ total, current, label }: ProgressDotsProps) {
  const safeTotal = Math.max(1, total);
  const clampedCurrent = Math.min(safeTotal - 1, Math.max(0, current));
  const percent = Math.round(((clampedCurrent + 1) / safeTotal) * 100);

  return (
    <div
      className="flex w-full flex-col items-center gap-2"
      role="progressbar"
      aria-valuenow={clampedCurrent + 1}
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-label={label ?? `Adım ${clampedCurrent + 1} / ${safeTotal}`}
    >
      {/* Yumuşak dolan ilmek/yol çubuğu */}
      <div className="relative h-3 w-full max-w-xs overflow-visible rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-600 transition-all duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-500 bg-amber-100 text-xs shadow-sm transition-all duration-300 ease-out"
          style={{ left: `${percent}%` }}
        >
          ★
        </span>
      </div>

      <div className="flex items-center justify-center gap-1.5 pt-0.5">
        {Array.from({ length: safeTotal }, (_, i) => {
          const isCurrent = i === clampedCurrent;
          const isDone = i < clampedCurrent;
          return (
            <span
              key={i}
              className={[
                'inline-block rounded-full transition-all duration-300',
                isCurrent
                  ? 'h-2.5 w-6 bg-blue-700'
                  : isDone
                    ? 'h-2.5 w-2.5 bg-emerald-600'
                    : 'h-2.5 w-2.5 bg-slate-300',
              ].join(' ')}
            />
          );
        })}
        <span className="ml-1.5 text-xs font-extrabold text-slate-700">
          {clampedCurrent + 1} / {safeTotal}
        </span>
      </div>
    </div>
  );
}
