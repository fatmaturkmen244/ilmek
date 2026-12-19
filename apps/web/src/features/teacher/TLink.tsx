import { Link, type LinkProps } from 'react-router-dom';

/** Öğretmen paneli bağlantısı: büyük dokunma alanı, router Link. */
export function TLink({ className = '', ...rest }: LinkProps) {
  return (
    <Link
      {...rest}
      className={`inline-flex min-h-[56px] items-center rounded-2xl border-2 border-blue-800 px-5 py-3 text-base font-bold text-blue-900 hover:bg-blue-50 ${className}`}
    />
  );
}
