// Dokununca patlayan kutlama balonları: saf CSS + satır içi SVG, paket yok, çevrimdışı.
// Katman pointer-events-none; yalnızca balonlar dokunulabilir. Kart içeriğindeki butonlar
// her zaman balonların üstündedir, bu yüzden hiçbir buton engellenmez.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

interface BalloonSpec {
  left: string; // yatay konum (%)
  rest: string; // hareketsiz moddaki dikey konum (izin yüksekliğine göre %)
  dur: string;
  delay: string;
  fill: string;
  shine: string;
  scale: number;
}

// Negatif gecikme: balonlar ilk karede ekrana dağılmış halde başlar.
const BALLOONS: BalloonSpec[] = [
  { left: '4%', rest: '58%', dur: '9s', delay: '-1s', fill: '#f472b6', shine: '#fbcfe8', scale: 1 },
  {
    left: '16%',
    rest: '18%',
    dur: '11s',
    delay: '-6s',
    fill: '#60a5fa',
    shine: '#bfdbfe',
    scale: 0.85,
  },
  {
    left: '28%',
    rest: '66%',
    dur: '10s',
    delay: '-3.5s',
    fill: '#fbbf24',
    shine: '#fef3c7',
    scale: 0.95,
  },
  {
    left: '41%',
    rest: '8%',
    dur: '12s',
    delay: '-9s',
    fill: '#34d399',
    shine: '#d1fae5',
    scale: 0.8,
  },
  {
    left: '55%',
    rest: '62%',
    dur: '9.5s',
    delay: '-5s',
    fill: '#a78bfa',
    shine: '#ede9fe',
    scale: 1,
  },
  {
    left: '67%',
    rest: '22%',
    dur: '10.5s',
    delay: '-2s',
    fill: '#fb923c',
    shine: '#ffedd5',
    scale: 0.9,
  },
  {
    left: '79%',
    rest: '54%',
    dur: '11.5s',
    delay: '-7.5s',
    fill: '#f87171',
    shine: '#fee2e2',
    scale: 0.85,
  },
  {
    left: '89%',
    rest: '12%',
    dur: '9s',
    delay: '-4s',
    fill: '#22d3ee',
    shine: '#cffafe',
    scale: 0.95,
  },
];

const SPARKS: Array<{ sx: string; sy: string; color: string }> = [
  { sx: '0px', sy: '-30px', color: '#f59e0b' },
  { sx: '26px', sy: '-16px', color: '#ec4899' },
  { sx: '26px', sy: '14px', color: '#10b981' },
  { sx: '0px', sy: '28px', color: '#3b82f6' },
  { sx: '-26px', sy: '14px', color: '#8b5cf6' },
  { sx: '-26px', sy: '-16px', color: '#f97316' },
];

export const BALLOON_COUNT = BALLOONS.length;

function BalloonSvg({ fill, shine }: { fill: string; shine: string }) {
  return (
    <svg viewBox="0 0 40 60" className="h-full w-full" fill="none">
      <path
        d="M20 2C9.5 2 3 10.5 3 20c0 11 8.5 19.5 15 22h4c6.5-2.5 15-11 15-22C37 10.5 30.5 2 20 2z"
        fill={fill}
      />
      <ellipse
        cx="13"
        cy="13"
        rx="4"
        ry="6"
        fill={shine}
        opacity="0.8"
        transform="rotate(-20 13 13)"
      />
      {/* Sevimli yüz */}
      <circle cx="15" cy="21" r="1.7" fill="#1e293b" />
      <circle cx="25" cy="21" r="1.7" fill="#1e293b" />
      <path
        d="M15.5 26.5c2.5 2.5 6.5 2.5 9 0"
        stroke="#1e293b"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M17.5 42h5l-1.2 3h-2.6z" fill={fill} />
      <path d="M20 45c-3 4 3 7 0 11" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function StarSpark({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 20 20" className="h-full w-full">
      <path
        d="M10 1l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 14.5 4.6 17.5l1.2-6L1.3 7.3l6.1-.7L10 1z"
        fill={color}
      />
    </svg>
  );
}

export interface BalloonCelebrationProps {
  /** Tebrik kartının içeriği; balonların üstünde durur ve butonları her zaman tıklanabilir. */
  children?: ReactNode;
}

export function BalloonCelebration({ children }: BalloonCelebrationProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [popped, setPopped] = useState<ReadonlySet<number>>(() => new Set());
  const [round, setRound] = useState(0);
  const poppedCount = popped.size;
  const allPopped = poppedCount >= BALLOONS.length;

  const pop = (idx: number) => {
    setPopped((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  };

  const relaunch = () => {
    setPopped(new Set());
    setRound((r) => r + 1);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        data-testid="balloon-layer"
        data-motion={reducedMotion ? 'reduced' : 'full'}
      >
        {BALLOONS.map((b, idx) => {
          const isPopped = popped.has(idx);
          const trackStyle = {
            left: b.left,
            '--rest': b.rest,
            '--dur': b.dur,
            '--delay': b.delay,
          } as CSSProperties;
          return (
            <div
              key={`${round}-${idx}`}
              style={trackStyle}
              className={[
                'ilmek-balloon-track pointer-events-none absolute top-0 h-full w-12',
                reducedMotion ? '' : 'ilmek-balloon-rise',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div
                className="relative h-16 w-12"
                style={{ transform: `scale(${b.scale})`, transformOrigin: '50% 0%' }}
              >
                {isPopped ? (
                  <span
                    className="pointer-events-none absolute inset-0"
                    data-testid={`balloon-popped-${idx}`}
                  >
                    <span
                      className="ilmek-pop-ring absolute left-1/2 top-4 -ml-4 h-8 w-8 rounded-full border-4"
                      style={{ borderColor: b.fill }}
                    />
                    {SPARKS.map((s, sIdx) => (
                      <span
                        key={sIdx}
                        className="ilmek-pop-spark absolute left-1/2 top-6 -ml-2 h-4 w-4"
                        style={{ '--sx': s.sx, '--sy': s.sy } as CSSProperties}
                      >
                        <StarSpark color={s.color} />
                      </span>
                    ))}
                  </span>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => pop(idx)}
                    className="pointer-events-auto absolute inset-0 cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0"
                    data-testid={`balloon-${idx}`}
                  >
                    <span
                      className={['block h-full w-full', reducedMotion ? '' : 'ilmek-balloon-sway']
                        .filter(Boolean)
                        .join(' ')}
                      style={idx % 2 === 1 ? { animationDelay: '-1.3s' } : undefined}
                    >
                      <BalloonSvg fill={b.fill} shine={b.shine} />
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* İçerik balonların üstünde; yalnızca butonlar/linkler dokunma alır. */}
      <div className="pointer-events-none relative z-10 space-y-4 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        {children}
        <div className="flex min-h-[52px] flex-wrap items-center justify-center gap-3">
          <p
            role="status"
            className="rounded-full bg-white/85 px-4 py-1.5 text-base font-extrabold text-emerald-900 shadow-sm"
            data-testid="balloon-counter"
          >
            {poppedCount === 0
              ? 'Balonlara dokun, patlat!'
              : allPopped
                ? `Hepsini patlattın! ${poppedCount} balon!`
                : `${poppedCount} balon patlattın!`}
          </p>
          {poppedCount > 0 ? (
            <button
              type="button"
              onClick={relaunch}
              className="min-h-[52px] cursor-pointer rounded-2xl border-2 border-emerald-700 bg-white px-4 text-sm font-bold text-emerald-900 transition-transform hover:bg-emerald-100 active:scale-[0.97] motion-reduce:transition-none"
              data-testid="balloon-relaunch"
            >
              🎈 Tekrar uçur
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
