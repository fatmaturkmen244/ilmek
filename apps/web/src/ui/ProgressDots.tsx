export interface ProgressDotsProps {
  total: number;
  current: number; // 0-tabanlı indeks
  label?: string;
}

export function ProgressDots({ total, current, label }: ProgressDotsProps) {
  const safeTotal = Math.max(1, total);
  const clampedCurrent = Math.min(safeTotal - 1, Math.max(0, current));
  return (
    <div
      className="flex flex-col items-center gap-1.5"
      role="progressbar"
      aria-valuenow={clampedCurrent + 1}
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-label={label ?? `Adım ${clampedCurrent + 1} / ${safeTotal}`}
    >
      <div className="flex items-center justify-center gap-2">
        {Array.from({ length: safeTotal }, (_, i) => {
          const isCurrent = i === clampedCurrent;
          const isDone = i < clampedCurrent;
          return (
            <span
              key={i}
              className={[
                'inline-block rounded-full transition-all',
                isCurrent
                  ? 'h-3.5 w-8 bg-blue-700'
                  : isDone
                    ? 'h-3 w-3 bg-emerald-700'
                    : 'h-3 w-3 bg-slate-300',
              ].join(' ')}
            />
          );
        })}
      </div>
      <span className="text-xs font-bold text-slate-700">
        {clampedCurrent + 1} / {safeTotal}
      </span>
    </div>
  );
}
