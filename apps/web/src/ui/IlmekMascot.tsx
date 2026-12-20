// "İlmek" maskotu: el sallayan, nefes alan gülümseyen yumak + pastel gökyüzü arka planı.
// Tamamen dekoratif (aria-hidden, pointer-events-none), saf SVG + CSS.

export function IlmekMascot({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      className={['pointer-events-none', className].filter(Boolean).join(' ')}
      fill="none"
      data-testid="ilmek-mascot"
    >
      {/* Gölge */}
      <ellipse cx="46" cy="89" rx="24" ry="4" fill="#0f172a" opacity="0.08" />
      {/* El sallayan ip kolu */}
      <g className="ilmek-mascot-wave">
        <path d="M70 52c6-4 10-10 12-17" stroke="#db2777" strokeWidth="5" strokeLinecap="round" />
        <circle cx="83" cy="32" r="5.5" fill="#f9a8d4" stroke="#db2777" strokeWidth="3" />
      </g>
      <g className="ilmek-mascot-breathe">
        {/* Yumak gövdesi */}
        <circle cx="46" cy="54" r="32" fill="#f9a8d4" stroke="#db2777" strokeWidth="3.5" />
        {/* İp sargıları */}
        <path d="M20 42c14-6 34-6 50 4" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 58c18-10 40-10 58 2" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 76c12-8 30-9 44-2" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" />
        <path d="M34 24c-6 14-6 40 4 60" stroke="#f472b6" strokeWidth="2.5" strokeLinecap="round" />
        {/* Yüz */}
        <ellipse cx="36" cy="52" rx="3.6" ry="4.4" fill="#1e293b" />
        <ellipse cx="56" cy="52" rx="3.6" ry="4.4" fill="#1e293b" />
        <circle cx="37.2" cy="50.4" r="1.3" fill="#ffffff" />
        <circle cx="57.2" cy="50.4" r="1.3" fill="#ffffff" />
        <circle cx="28" cy="61" r="4.5" fill="#fb7185" opacity="0.55" />
        <circle cx="64" cy="61" r="4.5" fill="#fb7185" opacity="0.55" />
        <path d="M38 62c4.5 5 11.5 5 16 0" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        {/* Örgü şişi */}
        <path d="M60 14l-10 22" stroke="#b45309" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="60.5" cy="13" r="3.5" fill="#fbbf24" />
      </g>
    </svg>
  );
}

export function WelcomeSkyBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      data-testid="welcome-sky"
    >
      <svg
        viewBox="0 0 360 160"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="ilmek-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eff6ff" />
            <stop offset="55%" stopColor="#fdf4ff" />
            <stop offset="100%" stopColor="#fefce8" />
          </linearGradient>
        </defs>
        <rect width="360" height="160" fill="url(#ilmek-sky)" />
      </svg>
      {/* Süzülen bulutlar */}
      <svg
        viewBox="0 0 80 40"
        className="ilmek-float-soft absolute -left-3 top-2 h-10 w-20 opacity-80"
        fill="#ffffff"
      >
        <path d="M18 34h44a12 12 0 0 0 0-24 16 16 0 0 0-30-2A13 13 0 0 0 18 34z" />
      </svg>
      <svg
        viewBox="0 0 80 40"
        className="ilmek-float-soft absolute bottom-1 right-24 h-8 w-16 opacity-70"
        style={{ animationDelay: '-3s' }}
        fill="#ffffff"
      >
        <path d="M18 34h44a12 12 0 0 0 0-24 16 16 0 0 0-30-2A13 13 0 0 0 18 34z" />
      </svg>
      {/* Pastel balonlar */}
      <svg
        viewBox="0 0 20 34"
        className="ilmek-float-soft absolute right-3 top-3 h-9 w-5 opacity-60"
        style={{ animationDelay: '-1.5s' }}
        fill="none"
      >
        <ellipse cx="10" cy="10" rx="8" ry="9.5" fill="#c4b5fd" />
        <path d="M10 20c-2 4 2 8 0 13" stroke="#a78bfa" strokeWidth="1.2" />
      </svg>
      <svg
        viewBox="0 0 20 34"
        className="ilmek-float-soft absolute bottom-3 left-1/2 h-8 w-5 opacity-50"
        style={{ animationDelay: '-4.5s' }}
        fill="none"
      >
        <ellipse cx="10" cy="10" rx="8" ry="9.5" fill="#fcd34d" />
        <path d="M10 20c-2 4 2 8 0 13" stroke="#f59e0b" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
