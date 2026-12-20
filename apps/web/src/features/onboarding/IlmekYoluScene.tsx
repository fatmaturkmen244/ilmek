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
const STOP_EMOJI = ['🎒', '⭐', '👋'] as const;
const STOP_CARD_CLASSES = [
  'border-blue-200 bg-blue-50',
  'border-amber-200 bg-amber-50',
  'border-emerald-200 bg-emerald-50',
] as const;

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
      className="relative overflow-x-hidden rounded-3xl border-2 border-sky-100 bg-gradient-to-b from-white via-sky-50/60 to-emerald-50/60 px-4 py-6 sm:px-6"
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
              {/* Düğüm: numaralı ilmek halkası */}
              <span
                aria-hidden="true"
                className="ilmek-yolu-knot absolute left-[7px] top-3 flex h-[30px] w-[30px] items-center justify-center rounded-full border-4 border-white text-sm font-extrabold text-white shadow"
                style={{ backgroundColor: STOP_COLORS[i] }}
              >
                {i + 1}
              </span>
              <div
                className={`relative overflow-hidden rounded-3xl border-2 p-3.5 ${STOP_CARD_CLASSES[i] ?? ''}`}
              >
                <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center">
                  {art ? (
                    <img
                      src={art}
                      alt=""
                      aria-hidden="true"
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className={`ilmek-sticker h-28 w-28 shrink-0 rounded-2xl border-4 border-white object-cover shadow-md min-[420px]:h-24 min-[420px]:w-24 ${i % 2 === 0 ? '-rotate-3' : 'rotate-3'}`}
                    />
                  ) : null}
                  <div className="relative z-10 min-w-0">
                    <h3 className="text-lg font-extrabold text-slate-950">
                      <span aria-hidden="true">{STOP_EMOJI[i]} </span>
                      {durak.baslik}
                    </h3>
                    <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-700">
                      {durak.metin}
                    </p>
                  </div>
                </div>
                {i === 1 && active && !reduced ? <StopBalloons /> : null}
              </div>
              {i === ILMEK_YOLU_METIN.duraklar.length - 1 ? (
                <div className="mt-5 space-y-3">
                  <p className="text-center text-base font-extrabold text-emerald-900">
                    {ILMEK_YOLU_METIN.sonCagri}
                  </p>
                  <BigButton
                    variant="primary"
                    fullWidth
                    icon="➜"
                    onClick={onStart}
                    className="ilmek-candy-button text-lg"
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
      className="pointer-events-none absolute right-0 top-0 h-28 w-24"
      data-testid="ilmek-yolu-balloons"
    >
      {Array.from({ length: count }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 30"
          className="ilmek-yolu-balloon absolute bottom-0 h-7 w-5"
          style={{
            left: `${10 + i * 28}%`,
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
