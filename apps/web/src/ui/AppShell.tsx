import type { ReactNode } from 'react';
import type { AiMode } from '@ilmek/shared';
import { OfflineBanner } from './OfflineBanner';
import { TopNav } from './TopNav';

export interface AppShellProps {
  children: ReactNode;
  aiMode?: AiMode;
  title?: string;
}

export function AppShell({ children, aiMode = 'off', title }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900">
      <TopNav aiMode={aiMode} />
      <OfflineBanner />
      <main className="mx-auto w-full max-w-2xl px-4 py-5 pb-12">
        {title ? <h1 className="mb-4 text-2xl font-extrabold text-slate-950">{title}</h1> : null}
        {children}
      </main>
    </div>
  );
}
