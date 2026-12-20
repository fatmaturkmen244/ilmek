// Karşılama ekranı: kaydırmaya bağlı "Örülen İlmek" hikâye sahnesi (3 durak).
// Teknik: iplik çizgisinin uzunluğu gerçek kaydırma konumundan hesaplanır (ileri-geri sarılır),
// duraklar eşik geçilince CSS geçişiyle belirir. Ek paket yok; yalnızca inline SVG + CSS.
import { useCallback, useRef } from 'react';
import { ILMEK_YOLU_METIN } from '../../app/metin';
import { BigButton, MOTION, usePrefersReducedMotion, useScrollProgress } from '../../ui';
import { ILMEK_YOLU_ART } from './ilmekYoluArt';

const THREAD_PATH =
  'M20 0 C 36 60, 4 120, 20 180 S 36 300, 20 360 S 4 480, 20 540 S 36 660, 20 720';
const STOP_COLORS = ['#2563eb', '#d97706', '#059669'] as const;

export interface IlmekYoluSceneProps {
  onStart: () => void;
}

export function IlmekYoluScene({ onStart }: IlmekYoluSceneProps) {
  const reduced = usePrefersReducedMotion();
  const threadRef = useRef<SVGPathElement>(null);

  const onProgress = useCallback((progress: number) => {
    const path = threadRef.current;
    if (path) path.style.strokeDashoffset = String(1 - progress);
  }, []);

  const { ref, stage } = useScrollProgress<HTMLElement>(onProgress, { disabled: reduced });

  return (
    <section
      ref={ref}
      aria-labelledby="ilmek-yolu-baslik"
      className="relative overflow-x-hidden rounded-3xl border-2 border-slate-200 bg-white px-4 py-6 sm:px-6"
      data-testid="ilmek-yolu-scene"
      data-stage={stage}
    >
      <h2 id="ilmek-yolu-baslik" className="mb-5 pl-12 text-lg font-extrabold text-slate-950">
        {ILMEK_YOLU_METIN.sahneBaslik}
      </h2>

      {/* Örülen iplik: süs katmanı, dokunmayı engellemez. */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-4 top-16 w-10"
        viewBox="0 0 40 720"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="ilmek-yolu-iplik" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={STOP_COLORS[0]} />
            <stop offset="50%" stopColor={STOP_COLORS[1]} />
            <stop offset="100%" stopColor={STOP_COLORS[2]} />
          </linearGradient>
        </defs>
        <path
          d={THREAD_PATH}
          stroke="#e2e8f0"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="6 8"
          vectorEffect="non-scaling-stroke"
        />
        <path
          ref={threadRef}
          d={THREAD_PATH}
          pathLength={1}
          stroke="url(#ilmek-yolu-iplik)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="1 1"
          strokeDashoffset={reduced ? 0 : 1}
          vectorEffect="non-scaling-stroke"
          className="ilmek-yolu-thread"
          style={{ transitionDuration: `${MOTION.threadSmoothMs}ms` }}
          data-testid="ilmek-yolu-thread"
        />
      </svg>

      <ol className="relative space-y-6">
        {ILMEK_YOLU_METIN.duraklar.map((durak, i) => {
          const active = stage > i;
          const art = ILMEK_YOLU_ART[i];
          return (
            <li
              key={durak.baslik}
              className="ilmek-yolu-stop relative pl-12"
              data-active={active ? 'true' : 'false'}
              data-testid={`ilmek-yolu-stop-${i + 1}`}
              style={{
                transitionDuration: `${MOTION.enterMs}ms`,
                ['--ilmek-enter-distance' as string]: `${MOTION.enterDistancePx}px`,
              }}
            >
              {/* Düğüm (ilmek halkası) */}
              <span
                aria-hidden="true"
                className="ilmek-yolu-knot absolute left-[11px] top-3 h-[22px] w-[22px] rounded-full border-4 bg-white"
                style={{ borderColor: STOP_COLORS[i] }}
              />
              <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-[#fffdf8] p-3">
                <div className="flex items-center gap-3">
                  {art ? (
                    <img
                      src={art}
                      alt=""
                      aria-hidden="true"
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                    />
                  ) : null}
                  <div className="relative z-10 min-w-0">
                    <h3 className="text-base font-extrabold text-slate-950">{durak.baslik}</h3>
                    <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-700">
                      {durak.metin}
                    </p>
                  </div>
                </div>
                {i === 1 && active && !reduced ? <StopBalloons /> : null}
              </div>
              {i === ILMEK_YOLU_METIN.duraklar.length - 1 ? (
                <div className="mt-4">
                  <BigButton
                    variant="primary"
                    fullWidth
                    icon="➜"
                    onClick={onStart}
                    data-testid="onboarding-start-end"
                  >
                    {ILMEK_YOLU_METIN.sonDugme}
                  </BigButton>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const BALLOON_COLORS = ['#f87171', '#fbbf24', '#60a5fa', '#34d399', '#a78bfa'] as const;

function StopBalloons() {
  const count = Math.max(0, Math.min(MOTION.stopBalloonCount, BALLOON_COLORS.length));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      data-testid="ilmek-yolu-balloons"
    >
      {Array.from({ length: count }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 30"
          className="ilmek-yolu-balloon absolute bottom-0 h-7 w-5"
          style={{
            left: `${4 + i * 7}%`,
            animationDuration: `${MOTION.stopBalloonRiseMs}ms`,
            animationDelay: `${i * 700}ms`,
          }}
        >
          <ellipse
            cx="10"
            cy="10"
            rx="8"
            ry="10"
            fill={BALLOON_COLORS[i % BALLOON_COLORS.length]}
          />
          <path d="M10 20 q -2 5 0 9" stroke="#94a3b8" strokeWidth="1" fill="none" />
        </svg>
      ))}
    </div>
  );
}
