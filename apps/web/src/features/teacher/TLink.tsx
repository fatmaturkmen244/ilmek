import type { AnchorHTMLAttributes } from 'react';

// TODO(K3): react-router Link hazır olunca bununla değiştir. Şimdilik düz bağlantı.
export function TLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      className={`inline-flex min-h-[52px] items-center rounded-lg border-2 border-blue-800 px-5 text-lg font-semibold text-blue-900 hover:bg-blue-50 ${props.className ?? ''}`}
    />
  );
}
