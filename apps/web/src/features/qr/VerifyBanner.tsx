import type { VerifyStatus } from '@ilmek/shared';
import { POST_SIGN_PROGRESS_TEXT, VERIFY_TEXT } from './labels';

const TONE_CLASS = {
  ok: 'border-green-700 bg-green-50 text-green-950',
  neutral: 'border-slate-500 bg-slate-100 text-slate-900',
  warn: 'border-amber-600 bg-amber-50 text-amber-950',
  danger: 'border-red-700 bg-red-50 text-red-950',
} as const;

export interface VerifyBannerProps {
  status: VerifyStatus;
  /** İmzadan sonra ilerleme işlendiyse true (decodeDefter sonucu). */
  hasPostSignProgress?: boolean;
}

/** Doğrulama durumu: renk + ikon + metin (yalnızca renge güvenilmez). */
export function VerifyBanner({ status, hasPostSignProgress = false }: VerifyBannerProps) {
  const v = VERIFY_TEXT[status];
  return (
    <div
      role="status"
      data-testid="verify-banner"
      data-status={status}
      className={`flex gap-3 rounded-lg border-2 p-4 ${TONE_CLASS[v.tone]}`}
    >
      <span aria-hidden="true" className="text-2xl font-bold leading-none">
        {v.icon}
      </span>
      <div>
        <p className="text-lg font-bold">{v.title}</p>
        <p className="text-base">{v.detail}</p>
        {status === 'signed_valid' && hasPostSignProgress && (
          <p data-testid="verify-post-sign-progress" className="mt-2 text-base font-medium">
            {POST_SIGN_PROGRESS_TEXT}
          </p>
        )}
      </div>
    </div>
  );
}
