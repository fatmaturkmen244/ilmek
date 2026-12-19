import { useEffect } from 'react';

export type ToastTone = 'info' | 'success' | 'warning';

export interface ToastProps {
  message: string | null;
  tone?: ToastTone;
  onClose: () => void;
  durationMs?: number;
}

const TONE_CLASSES: Record<ToastTone, string> = {
  info: 'border-blue-800 bg-blue-50 text-blue-950',
  success: 'border-emerald-800 bg-emerald-50 text-emerald-950',
  warning: 'border-amber-800 bg-amber-100 text-amber-950',
};

export function Toast({ message, tone = 'info', onClose, durationMs = 4000 }: ToastProps) {
  useEffect(() => {
    if (!message || durationMs <= 0) return;
    const id = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(id);
  }, [message, durationMs, onClose]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-bold shadow-lg ${TONE_CLASSES[tone]}`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bildirimi kapat"
          className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl px-2 text-base font-extrabold hover:bg-black/5 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
