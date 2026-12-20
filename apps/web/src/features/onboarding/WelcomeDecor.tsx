// Karşılama kartının süs katmanı: güneş, iki bulut ve minik yıldızlar.
// Yalnızca dekor: ekran okuyucuya kapalı, dokunmayı engellemez.
export function WelcomeDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      data-testid="welcome-decor"
    >
      {/* Güneş */}
      <svg viewBox="0 0 80 80" className="absolute -right-4 -top-4 h-24 w-24 opacity-90">
        <circle cx="40" cy="40" r="20" fill="#fde68a" />
        <circle cx="40" cy="40" r="14" fill="#fbbf24" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <line
              key={i}
              x1={40 + Math.cos(a) * 26}
              y1={40 + Math.sin(a) * 26}
              x2={40 + Math.cos(a) * 34}
              y2={40 + Math.sin(a) * 34}
              stroke="#fbbf24"
              strokeWidth="4"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Bulutlar (hafif süzülür) */}
      <svg viewBox="0 0 64 32" className="ilmek-float-soft absolute right-20 top-6 h-8 w-16">
        <path
          d="M14 28h36a10 10 0 0 0 0-20 14 14 0 0 0-26-2A11 11 0 0 0 14 28z"
          fill="#ffffff"
          stroke="#bae6fd"
          strokeWidth="2"
        />
      </svg>
      <svg
        viewBox="0 0 64 32"
        className="ilmek-float-soft absolute -left-3 top-1/2 h-7 w-14 opacity-80"
        style={{ animationDelay: '1.2s' }}
      >
        <path
          d="M14 28h36a10 10 0 0 0 0-20 14 14 0 0 0-26-2A11 11 0 0 0 14 28z"
          fill="#ffffff"
          stroke="#bae6fd"
          strokeWidth="2"
        />
      </svg>

      {/* Minik yıldızlar */}
      <svg viewBox="0 0 20 20" className="absolute bottom-24 right-5 h-4 w-4">
        <path
          d="M10 1l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.4 4.7 17.4l1.2-6L1.4 7.3l6-.7z"
          fill="#f9a8d4"
        />
      </svg>
      <svg viewBox="0 0 20 20" className="absolute left-6 top-24 h-3 w-3">
        <path
          d="M10 1l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.4 4.7 17.4l1.2-6L1.4 7.3l6-.7z"
          fill="#86efac"
        />
      </svg>
    </div>
  );
}
