import { BigButton } from './BigButton';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Vazgeç',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-slate-300 bg-white p-6 shadow-xl">
        <h2 id="confirm-dialog-title" className="text-xl font-extrabold text-slate-900">
          {title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-slate-700">{description}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <BigButton
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            fullWidth
            data-testid="confirm-dialog-ok"
          >
            {confirmLabel}
          </BigButton>
          <BigButton
            variant="secondary"
            onClick={onCancel}
            fullWidth
            data-testid="confirm-dialog-cancel"
          >
            {cancelLabel}
          </BigButton>
        </div>
      </div>
    </div>
  );
}
