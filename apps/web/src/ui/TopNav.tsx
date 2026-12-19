import { Link, useLocation } from 'react-router-dom';
import type { AiMode } from '@ilmek/shared';
import { APP_AD, NAV_METIN } from '../app/metin';
import { AiModeBadge } from './Badges';
import { OfflineBanner } from './OfflineBanner';

export interface TopNavProps {
  aiMode?: AiMode;
}

export function TopNav({ aiMode = 'off' }: TopNavProps) {
  const { pathname } = useLocation();
  const isTeacher = pathname.startsWith('/ogretmen');
  const isSettings = pathname.startsWith('/ayarlar');
  const isStudent = !isTeacher && !isSettings;

  const tabClass = (active: boolean) =>
    [
      'inline-flex min-h-[44px] items-center justify-center rounded-xl px-3.5 py-2 text-sm font-bold transition-colors',
      active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-900 hover:bg-slate-200',
    ].join(' ');

  return (
    <header className="sticky top-0 z-30 border-b-2 border-slate-300 bg-white">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-1.5 text-lg font-extrabold text-slate-950 no-underline"
          >
            <img src="/icon.svg" alt="" className="h-7 w-7 rounded-lg" />
            <span>{APP_AD}</span>
          </Link>
        </div>

        <nav aria-label="Ana gezinme" className="flex items-center gap-1.5">
          <Link
            to="/"
            className={tabClass(isStudent)}
            aria-current={isStudent ? 'page' : undefined}
            data-testid="nav-student"
          >
            {NAV_METIN.ogrenci}
          </Link>
          <Link
            to="/ogretmen"
            className={tabClass(isTeacher)}
            aria-current={isTeacher ? 'page' : undefined}
            data-testid="nav-teacher"
          >
            {NAV_METIN.ogretmen}
          </Link>
          <Link
            to="/ayarlar"
            className={tabClass(isSettings)}
            aria-current={isSettings ? 'page' : undefined}
            aria-label={NAV_METIN.ayarlar}
            data-testid="nav-settings"
          >
            ⚙ {NAV_METIN.ayarlar}
          </Link>
        </nav>

        <div className="flex items-center gap-1.5">
          <AiModeBadge mode={aiMode} />
          <OfflineBanner compact />
        </div>
      </div>
    </header>
  );
}
