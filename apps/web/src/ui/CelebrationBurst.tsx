// Saf CSS + SVG kutlama efekti (çevrimdışı, hafif, prefers-reduced-motion uyumlu).
import type { CSSProperties } from 'react';

export interface CelebrationBurstProps {
  variant?: 'star' | 'trophy';
}

interface ConfettiPiece {
  tx: string;
  ty: string;
  rot: string;
  delay: string;
  color: string;
  shape: 'circle' | 'rect';
}

const CONFETTI: ConfettiPiece[] = [
  { tx: '-88px', ty: '-46px', rot: '-45deg', delay: '0ms', color: '#f59e0b', shape: 'rect' },
  { tx: '-64px', ty: '-68px', rot: '35deg', delay: '40ms', color: '#10b981', shape: 'circle' },
  { tx: '-34px', ty: '-78px', rot: '-60deg', delay: '80ms', color: '#2563eb', shape: 'rect' },
  { tx: '-10px', ty: '-84px', rot: '50deg', delay: '20ms', color: '#f97316', shape: 'circle' },
  { tx: '18px', ty: '-82px', rot: '-35deg', delay: '60ms', color: '#8b5cf6', shape: 'rect' },
  { tx: '46px', ty: '-72px', rot: '65deg', delay: '100ms', color: '#10b981', shape: 'circle' },
  { tx: '74px', ty: '-56px', rot: '-50deg', delay: '30ms', color: '#f59e0b', shape: 'rect' },
  { tx: '92px', ty: '-36px', rot: '40deg', delay: '90ms', color: '#2563eb', shape: 'circle' },
  { tx: '-76px', ty: '-18px', rot: '70deg', delay: '120ms', color: '#ec4899', shape: 'circle' },
  { tx: '80px', ty: '-14px', rot: '-65deg', delay: '110ms', color: '#f97316', shape: 'rect' },
];

export function CelebrationBurst({ variant = 'star' }: CelebrationBurstProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative mx-auto flex h-24 w-24 items-center justify-center"
      data-testid="celebration-burst"
    >
      {CONFETTI.map((p, idx) => {
        const style = {
          '--tx': p.tx,
          '--ty': p.ty,
          '--rot': p.rot,
          animationDelay: p.delay,
          backgroundColor: p.color,
        } as CSSProperties;
        return (
          <span
            key={idx}
            style={style}
            className={[
              'ilmek-confetti-piece absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5',
              p.shape === 'circle' ? 'h-3 w-3 rounded-full' : 'h-2.5 w-3.5 rounded-sm',
            ].join(' ')}
          />
        );
      })}

      <div className="ilmek-star-pop relative z-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-amber-400 bg-amber-100 shadow-md">
        {variant === 'trophy' ? (
          <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
            <path
              d="M20 14h24v12c0 8.5-5.4 15-12 15s-12-6.5-12-15V14z"
              fill="#f59e0b"
              stroke="#b45309"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M20 18h-7c0 9 3.5 13 8 13M44 18h7c0 9-3.5 13-8 13"
              stroke="#b45309"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M32 41v9M23 50h18" stroke="#b45309" strokeWidth="4" strokeLinecap="round" />
            <path
              d="M32 20l2.3 4.7 5.2.8-3.7 3.6.9 5.1-4.7-2.4-4.7 2.4.9-5.1-3.7-3.6 5.2-.8L32 20z"
              fill="#fef3c7"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
            <path
              d="M32 8l6.8 13.8 15.2 2.2-11 10.7 2.6 15.1L32 42.6 18.4 49.8 21 34.7 10 24l15.2-2.2L32 8z"
              fill="#f59e0b"
              stroke="#b45309"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
