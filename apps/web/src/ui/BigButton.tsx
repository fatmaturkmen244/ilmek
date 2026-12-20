import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type BigButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BigButtonVariant;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<BigButtonVariant, string> = {
  primary:
    'bg-blue-700 text-white border-blue-800 hover:bg-blue-800 active:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:border-slate-300',
  secondary:
    'bg-white text-slate-900 border-slate-400 hover:bg-slate-100 active:bg-slate-200 disabled:bg-slate-100 disabled:text-slate-500',
  danger:
    'bg-red-700 text-white border-red-800 hover:bg-red-800 active:bg-red-900 disabled:bg-slate-300 disabled:text-slate-600',
  ghost:
    'bg-transparent text-blue-800 border-transparent hover:bg-blue-50 active:bg-blue-100 disabled:text-slate-400',
};

export function BigButton({
  variant = 'primary',
  icon,
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: BigButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-3 text-base font-bold leading-snug transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 motion-reduce:transition-colors select-none cursor-pointer touch-manipulation disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon ? (
        <span aria-hidden="true" className="shrink-0 text-lg leading-none">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
