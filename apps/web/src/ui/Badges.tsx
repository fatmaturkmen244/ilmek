import type { AiMode, ReviewStatus, TopicState } from '@ilmek/shared';
import { AI_MOD_METIN, DURUM_METIN, INCELEME_METIN } from '../app/metin';

const STATUS_STYLE: Record<TopicState, { classes: string; icon: string }> = {
  mastered: {
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-700',
    icon: '✓',
  },
  in_progress: {
    classes: 'bg-amber-50 text-amber-950 border-amber-700',
    icon: '◐',
  },
  needs_support: {
    classes: 'bg-orange-100 text-orange-950 border-orange-700',
    icon: '↑',
  },
  not_measured: {
    classes: 'bg-slate-100 text-slate-800 border-slate-500',
    icon: '○',
  },
};

export function StatusBadge({ state }: { state: TopicState }) {
  const style = STATUS_STYLE[state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold whitespace-nowrap ${style.classes}`}
    >
      <span aria-hidden="true" className="text-base leading-none">
        {style.icon}
      </span>
      <span>{DURUM_METIN[state]}</span>
    </span>
  );
}

const REVIEW_STYLE: Record<ReviewStatus, { classes: string; icon: string }> = {
  auto_verified: {
    classes: 'bg-sky-50 text-sky-950 border-sky-700',
    icon: '✓',
  },
  adult_approved: {
    classes: 'bg-emerald-50 text-emerald-950 border-emerald-700',
    icon: '★',
  },
};

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  const style = REVIEW_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${style.classes}`}
    >
      <span aria-hidden="true">{style.icon}</span>
      <span>{INCELEME_METIN[status]}</span>
    </span>
  );
}

const AI_STYLE: Record<AiMode, { classes: string; icon: string }> = {
  live: {
    classes: 'bg-emerald-50 text-emerald-950 border-emerald-700',
    icon: '●',
  },
  mock: {
    classes: 'bg-amber-100 text-amber-950 border-amber-800',
    icon: '◆',
  },
  off: {
    classes: 'bg-slate-200 text-slate-900 border-slate-600',
    icon: '○',
  },
};

export function AiModeBadge({ mode }: { mode: AiMode }) {
  const style = AI_STYLE[mode];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${style.classes}`}
      data-testid="ai-mode-badge"
    >
      <span aria-hidden="true">{style.icon}</span>
      <span>{AI_MOD_METIN[mode]}</span>
    </span>
  );
}
