import { CEVRIM_METIN } from '../app/metin';
import { useOnlineStatus } from '../pwa/useOnlineStatus';

export interface OfflineBannerProps {
  /** Sadece rozet göster (TopNav içinde) veya tam uyarı şeridi göster. */
  compact?: boolean;
  /** Testlerde dışarıdan geçersiz kılma. */
  onlineOverride?: boolean;
}

export function OfflineBanner({ compact = false, onlineOverride }: OfflineBannerProps) {
  const detectedOnline = useOnlineStatus();
  const online = onlineOverride ?? detectedOnline;

  if (compact) {
    return (
      <span
        data-testid="online-badge"
        className={[
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap',
          online
            ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
            : 'border-amber-800 bg-amber-100 text-amber-950',
        ].join(' ')}
      >
        <span aria-hidden="true">{online ? '●' : '✕'}</span>
        <span>{online ? CEVRIM_METIN.cevrimici : CEVRIM_METIN.cevrimdisi}</span>
      </span>
    );
  }

  if (online) return null;

  return (
    <div
      role="status"
      data-testid="offline-banner"
      className="border-b-2 border-amber-700 bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-950"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-2">
        <span aria-hidden="true" className="text-base">
          ⚡
        </span>
        <span>{CEVRIM_METIN.cevrimdisiAciklama}</span>
      </div>
    </div>
  );
}
