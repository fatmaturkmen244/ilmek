// "İlmek zinciri" ilerleme göstergesi: tamamlanan adımlar birbirine bağlanan renkli halkalar,
// aktif halka hafifçe zıplar/parlar (prefers-reduced-motion'da durur).
export interface ProgressDotsProps {
  total: number;
  current: number; // 0-tabanlı indeks
  label?: string;
}

const RING_COLORS = [
  { border: 'border-pink-500', bg: 'bg-pink-100', link: 'bg-pink-400' },
  { border: 'border-sky-500', bg: 'bg-sky-100', link: 'bg-sky-400' },
  { border: 'border-amber-500', bg: 'bg-amber-100', link: 'bg-amber-400' },
  { border: 'border-emerald-500', bg: 'bg-emerald-100', link: 'bg-emerald-400' },
  { border: 'border-violet-500', bg: 'bg-violet-100', link: 'bg-violet-400' },
] as const;

function ringColor(i: number) {
  return RING_COLORS[i % RING_COLORS.length] ?? RING_COLORS[0];
}

export function ProgressDots({ total, current, label }: ProgressDotsProps) {
  const safeTotal = Math.max(1, total);
  const clampedCurrent = Math.min(safeTotal - 1, Math.max(0, current));

  return (
    <div
      className="flex w-full flex-col items-center gap-1.5"
      role="progressbar"
      aria-valuenow={clampedCurrent + 1}
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-label={label ?? `Adım ${clampedCurrent + 1} / ${safeTotal}`}
    >
      <div
        aria-hidden="true"
        className="flex w-full max-w-xs items-center justify-center py-1"
        data-testid="ilmek-chain"
      >
        {Array.from({ length: safeTotal }, (_, i) => {
          const isCurrent = i === clampedCurrent;
          const isDone = i < clampedCurrent;
          const color = ringColor(i);
          return (
            <div
              key={i}
              className="flex min-w-0 items-center"
              style={{ flex: i === 0 ? '0 0 auto' : '1 1 0' }}
            >
              {i > 0 ? (
                <span
                  className={[
                    'mx-[-2px] block h-1.5 min-w-[6px] flex-1 rounded-full transition-colors duration-300',
                    isDone || isCurrent ? ringColor(i - 1).link : 'bg-slate-200',
                  ].join(' ')}
                />
              ) : null}
              <span
                data-state={isCurrent ? 'current' : isDone ? 'done' : 'todo'}
                className={[
                  'relative z-[1] block shrink-0 rounded-full transition-all duration-300',
                  isCurrent
                    ? `ilmek-chain-active h-7 w-7 border-[5px] ${color.border} bg-white`
                    : isDone
                      ? `h-5 w-5 border-4 ${color.border} ${color.bg}`
                      : 'h-5 w-5 border-[3px] border-dashed border-slate-300 bg-white',
                ].join(' ')}
              />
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
