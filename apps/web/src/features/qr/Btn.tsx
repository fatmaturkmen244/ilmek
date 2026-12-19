import type { ButtonHTMLAttributes } from 'react';

// TODO(K3): ui/BigButton hazır olunca bununla değiştir. Şimdilik qr/ içinde yerel (≥52px).
export function Btn({
  variant = 'primary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }) {
  const look =
    variant === 'primary'
      ? 'bg-blue-800 text-white hover:bg-blue-900'
      : 'border-2 border-blue-800 bg-white text-blue-900 hover:bg-blue-50';
  return (
    <button
      type="button"
      className={`min-h-[52px] rounded-lg px-5 text-lg font-semibold disabled:opacity-50 ${look} ${className}`}
      {...rest}
    />
  );
}
