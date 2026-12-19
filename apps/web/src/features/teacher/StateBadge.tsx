import type { TopicState } from '@ilmek/shared';
import { STATE_TEXT } from './labels';

// TODO(K3): ui/StatusBadge hazır olunca bununla değiştir. Renk + ikon + metin.
export function StateBadge({ state }: { state: TopicState }) {
  const s = STATE_TEXT[state];
  return (
    <span
      data-state={state}
      className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-base font-semibold ${s.cls}`}
    >
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}
