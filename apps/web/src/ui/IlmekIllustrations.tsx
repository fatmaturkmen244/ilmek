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
