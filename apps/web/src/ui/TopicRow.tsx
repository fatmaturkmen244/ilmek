import type { ReactNode } from 'react';
import type { TopicEntry } from '@ilmek/shared';
import { DERS_AD } from '../app/metin';
import { StatusBadge } from './Badges';

export interface TopicRowProps {
  topic: Pick<TopicEntry, 'id' | 'title' | 'subject' | 'state' | 'confidence'>;
  action?: ReactNode;
}

export function TopicRow({ topic, action }: TopicRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-300 bg-white p-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
          {DERS_AD[topic.subject]}
        </p>
        <p className="mt-0.5 text-base font-bold text-slate-900 break-words">{topic.title}</p>
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge state={topic.state} />
        {action}
      </div>
    </div>
  );
}
