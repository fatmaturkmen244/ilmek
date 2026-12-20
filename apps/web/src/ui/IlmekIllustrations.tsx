// Hafif, çevrimdışı satır içi SVG illüstrasyonlar (harici görsel/CDN yok).
import type { FormatPref } from '@ilmek/shared';

export function WelcomePathIllustration() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex w-full max-w-sm items-center justify-center rounded-2xl border-2 border-blue-100 bg-gradient-to-br from-blue-50 via-amber-50/70 to-emerald-50 p-4"
      data-testid="welcome-illustration"
    >
      <svg viewBox="0 0 320 112" className="h-24 w-full" fill="none">
        {/* Yumuşak ilmek patikası */}
        <path
          d="M24 84 C 72 84, 72 32, 128 32 C 184 32, 184 84, 240 60 C 266 49, 278 36, 292 34"
          stroke="#1d4ed8"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="12 10"
        />
        {/* Renkli ilmek düğümleri */}
        <circle cx="32" cy="83" r="11" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="3.5" />
        <circle cx="32" cy="83" r="4" fill="#1d4ed8" />

        <circle cx="128" cy="32" r="12" fill="#fef3c7" stroke="#d97706" strokeWidth="3.5" />
        <circle cx="128" cy="32" r="4.5" fill="#d97706" />

        <circle cx="222" cy="66" r="12" fill="#d1fae5" stroke="#059669" strokeWidth="3.5" />
        <path
          d="M217 66l3.5 3.5 6.5-7"
          stroke="#059669"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hedefte parlak yıldız */}
        <circle cx="290" cy="34" r="16" fill="#fef3c7" stroke="#f59e0b" strokeWidth="3" />
        <path
          d="M290 22l3.1 6.3 7 1-5 4.9 1.2 6.9-6.3-3.3-6.3 3.3 1.2-6.9-5-4.9 7-1L290 22z"
          fill="#f59e0b"
        />
      </svg>
    </div>
  );
}

export function FormatPrefIcon({ format, selected }: { format: FormatPref; selected: boolean }) {
  const stroke = selected ? '#ffffff' : '#1d4ed8';
  const accent = selected ? '#fde68a' : '#f59e0b';
  const bg = selected ? 'bg-blue-600/70' : 'bg-blue-50';

  return (
    <span
      aria-hidden="true"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}
    >
      {format === 'visual' ? (
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
          <rect x="4" y="6" width="28" height="24" rx="4" stroke={stroke} strokeWidth="2.5" />
          <circle cx="13" cy="14" r="3" fill={accent} />
          <path
            d="M7 26l7-7 5 5 4-4 6 6"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : format === 'example' ? (
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
          <rect x="6" y="4" width="24" height="28" rx="4" stroke={stroke} strokeWidth="2.5" />
          <path d="M11 12h14M11 18h9" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M12 25l3.5 3.5L23 21"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
          <circle cx="10" cy="10" r="3.5" fill={accent} />
          <path d="M17 10h12" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="10" cy="18" r="3.5" fill={accent} />
          <path d="M17 18h12" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="10" cy="26" r="3.5" fill={accent} />
          <path d="M17 26h12" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

export function IlmekStitchBadge({ count }: { count: number }) {
  return (
    <div
      className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-amber-400 bg-amber-50 px-3.5 py-2 text-sm font-extrabold text-amber-950"
      data-testid="ilmek-stitch-badge"
    >
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-6 w-6 shrink-0" fill="none">
        <circle cx="16" cy="16" r="13" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
        <path
          d="M16 7l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L16 7z"
          fill="#f59e0b"
        />
      </svg>
      <span>{count > 0 ? `${count} ilmek ördün!` : 'İlk ilmeğini örmeye hazırsın'}</span>
    </div>
  );
}

export function HomeSkyDecor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Sol üst hafif pastel bulut */}
      <svg
        viewBox="0 0 120 48"
        className="ilmek-cloud-drift absolute -top-2 right-16 h-10 w-24 opacity-55"
        fill="none"
      >
        <path
          d="M24 38h68a14 14 0 0 0 2-27.8A20 20 0 0 0 56 12a16 16 0 0 0-30 6 12 12 0 0 0-2 20z"
          fill="#dbeafe"
        />
      </svg>
      {/* Sağ alt küçük pastel balonlar */}
      <svg
        viewBox="0 0 64 76"
        className="ilmek-cloud-drift absolute -bottom-1 right-2 h-16 w-14 opacity-45"
        style={{ animationDelay: '1.5s' }}
        fill="none"
      >
        <ellipse cx="22" cy="24" rx="12" ry="15" fill="#fde68a" />
        <path d="M22 39c-2 6 2 10-1 16" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
        <ellipse cx="44" cy="30" rx="10" ry="13" fill="#fbcfe8" />
        <path d="M44 43c2 5-2 9 1 14" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function IlmekMascot() {
  return (
    <div
      aria-hidden="true"
      className="ilmek-mascot-breathe flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-amber-50 shadow-sm"
      data-testid="ilmek-mascot"
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none">
        {/* Yumuşak el sallayan kol */}
        <g className="ilmek-mascot-wave">
          <path d="M47 36c6-3 9-8 10-12" stroke="#1d4ed8" strokeWidth="5" strokeLinecap="round" />
          <circle cx="57" cy="23" r="3.5" fill="#f59e0b" />
        </g>
        {/* Sol kol */}
        <path d="M17 37c-5 2-7 5-8 8" stroke="#1d4ed8" strokeWidth="5" strokeLinecap="round" />
        {/* İlmek yumağı gövdesi */}
        <circle cx="32" cy="34" r="18" fill="#2563eb" stroke="#1e40af" strokeWidth="2.5" />
        {/* Yumak çizgileri */}
        <path
          d="M18 26c9-4 19-4 28 0M16 41c10 4 22 4 32 0"
          stroke="#60a5fa"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Üstte küçük sarı ilmek tacı */}
        <circle cx="32" cy="14" r="4.5" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
        {/* Neşeli gözler ve gülümseme */}
        <circle cx="26" cy="32" r="2.6" fill="#ffffff" />
        <circle cx="38" cy="32" r="2.6" fill="#ffffff" />
        <circle cx="26.6" cy="31.7" r="1.2" fill="#0f172a" />
        <circle cx="38.6" cy="31.7" r="1.2" fill="#0f172a" />
        <path
          d="M26 39c2.2 3 9.8 3 12 0"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Pembe yanaklar */}
        <circle cx="21" cy="36.5" r="2.2" fill="#f9a8d4" opacity="0.8" />
        <circle cx="43" cy="36.5" r="2.2" fill="#f9a8d4" opacity="0.8" />
      </svg>
    </div>
  );
}
