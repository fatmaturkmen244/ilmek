// Etkileşimli, saf CSS + SVG kutlama balonları (çevrimdışı, 60fps, prefers-reduced-motion uyumlu).
import { useState, type CSSProperties } from 'react';

interface BalloonSpec {
  id: number;
  left: string;
  color: string;
  highlight: string;
  dur: string;
  delay: string;
  sway: string;
}

const BALLOONS: BalloonSpec[] = [
  {
    id: 0,
    left: '6%',
    color: '#f97316',
    highlight: '#ffedd5',
    dur: '6.4s',
    delay: '0s',
    sway: '8px',
  },
  {
    id: 1,
    left: '17%',
    color: '#2563eb',
    highlight: '#dbeafe',
    dur: '7.2s',
    delay: '0.7s',
    sway: '-9px',
  },
  {
    id: 2,
    left: '29%',
    color: '#10b981',
    highlight: '#d1fae5',
    dur: '5.9s',
    delay: '1.3s',
    sway: '7px',
  },
  {
    id: 3,
    left: '42%',
    color: '#ec4899',
    highlight: '#fce7f3',
    dur: '6.8s',
    delay: '0.3s',
    sway: '-8px',
  },
  {
    id: 4,
    left: '55%',
    color: '#f59e0b',
    highlight: '#fef3c7',
    dur: '6.1s',
    delay: '1.1s',
    sway: '9px',
  },
  {
    id: 5,
    left: '68%',
    color: '#8b5cf6',
    highlight: '#ede9fe',
    dur: '7.0s',
    delay: '0.5s',
    sway: '-7px',
  },
  {
    id: 6,
    left: '79%',
    color: '#06b6d4',
    highlight: '#cffafe',
    dur: '6.3s',
    delay: '1.6s',
    sway: '8px',
  },
  {
    id: 7,
    left: '88%',
    color: '#f43f5e',
    highlight: '#ffe4e6',
    dur: '6.7s',
    delay: '0.9s',
    sway: '-8px',
  },
];

export function BalloonCelebration() {
  const [poppedIds, setPoppedIds] = useState<number[]>([]);

  const handlePop = (id: number) => {
    setPoppedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const poppedCount = poppedIds.length;

  return (
    <>
      {/* Arka plan süzülen balonlar: kapsayıcı pointer-events-none, yalnızca balonlar tıklanabilir */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        data-testid="balloon-celebration"
      >
        {BALLOONS.map((b) => {
          const popped = poppedIds.includes(b.id);
          const style = {
            left: b.left,
            '--dur': b.dur,
            '--delay': b.delay,
            '--sway': b.sway,
          } as CSSProperties;

          if (popped) {
            return (
              <span
                key={b.id}
                aria-hidden="true"
                style={{ left: b.left }}
                className="ilmek-pop-spark pointer-events-none absolute top-1/3 flex h-10 w-10 items-center justify-center"
              >
                <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none">
                  <path
                    d="M20 4l3.5 9.5L33 17l-9.5 3.5L20 30l-3.5-9.5L7 17l9.5-3.5L20 4z"
                    fill="#f59e0b"
                  />
                  <circle cx="8" cy="9" r="2.5" fill={b.color} />
                  <circle cx="32" cy="10" r="2.5" fill={b.color} />
                  <circle cx="29" cy="31" r="2" fill="#10b981" />
                </svg>
              </span>
            );
          }

          return (
            <button
              key={b.id}
              type="button"
              onClick={() => handlePop(b.id)}
              style={style}
              aria-label="Balonu patlat"
              data-testid={`celebration-balloon-${b.id}`}
              className="ilmek-balloon-float pointer-events-auto absolute bottom-0 flex h-14 w-11 cursor-pointer items-center justify-center bg-transparent p-0 transition-transform active:scale-125"
            >
              <svg viewBox="0 0 44 62" className="h-14 w-10 drop-shadow-sm" fill="none">
                <ellipse cx="22" cy="22" rx="16" ry="19" fill={b.color} />
                <ellipse cx="16" cy="15" rx="4" ry="6" fill={b.highlight} opacity="0.7" />
                <polygon points="19,41 25,41 22,45" fill={b.color} />
                <path
                  d="M22 45 C 19 50, 25 54, 21 60"
                  stroke="#64748b"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          );
        })}
      </div>

      {/* Çocuk balon patlattığında neşeli sayaç */}
      {poppedCount > 0 ? (
        <p
          role="status"
          data-testid="balloon-pop-counter"
          className="ilmek-hint-reveal relative z-10 mx-auto inline-flex items-center gap-1.5 rounded-full border-2 border-amber-400 bg-amber-100 px-3.5 py-1 text-sm font-extrabold text-amber-950"
        >
          <span aria-hidden="true">🎈</span>
          <span>
            {poppedCount === BALLOONS.length
              ? `Harika! ${poppedCount} balonun hepsini patlattın!`
              : `${poppedCount} balon patlattın!`}
          </span>
        </p>
      ) : null}
    </>
  );
}
