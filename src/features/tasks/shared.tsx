import type { ReactNode } from 'react';
import { ChevronEnd, cn } from '@/components';

/** Numbered steps (assignment and assessment instructions). */
export function NumberedList({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((text, i) => (
        <li key={i} className="flex gap-3">
          <span className="tnum mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-tint-slate text-micro font-bold text-ink2">{i + 1}</span>
          <span className="auto-dir min-w-0 flex-1 text-body text-ink2">{text}</span>
        </li>
      ))}
    </ol>
  );
}

export interface Fact {
  label: string;
  value: ReactNode;
}

/** Compact grid of key facts separated by hairlines. */
export function FactGrid({ facts, cols = 3 }: { facts: Fact[]; cols?: 2 | 3 }) {
  const filler = (cols - (facts.length % cols)) % cols;
  return (
    <dl className={cn('grid gap-px overflow-hidden rounded-card border border-line bg-line', cols === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
      {facts.map((f) => (
        <div key={f.label} className="min-w-0 bg-surface px-3 py-3">
          <dt className="text-micro font-medium text-ink3">{f.label}</dt>
          <dd className="tnum mt-0.5 break-words text-body font-semibold text-ink">{f.value}</dd>
        </div>
      ))}
      {Array.from({ length: filler }).map((_, i) => (
        <div key={`filler-${i}`} className="bg-surface" aria-hidden />
      ))}
    </dl>
  );
}

/** Row used by the task lists: title, context, meta, then a status badge with a short note. */
export function TaskListRow({
  leading,
  title,
  context,
  meta,
  badge,
  note,
  noteTone = 'neutral',
  onClick,
}: {
  leading: ReactNode;
  title: string;
  context?: string;
  meta?: string;
  badge?: ReactNode;
  note?: string;
  noteTone?: 'neutral' | 'danger' | 'warning' | 'success';
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="press flex w-full items-start gap-3 px-4 py-3.5 text-start active:bg-sunken">
      {leading}
      <span className="min-w-0 flex-1">
        <span className="auto-dir line-clamp-2 text-body font-semibold text-ink">{title}</span>
        {context && <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">{context}</span>}
        {meta && <span className="tnum block truncate text-caption text-ink3">{meta}</span>}
        {(badge != null || note) && (
          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            {badge}
            {note && (
              <span
                className={cn(
                  'tnum text-caption font-semibold',
                  noteTone === 'neutral' && 'text-ink2',
                  noteTone === 'danger' && 'text-danger-ink',
                  noteTone === 'warning' && 'text-warning-ink',
                  noteTone === 'success' && 'text-success-ink',
                )}
              >
                {note}
              </span>
            )}
          </span>
        )}
      </span>
      <ChevronEnd className="mt-2.5" />
    </button>
  );
}

/** Small "label: value" stat used on result screens. */
export function StatCell({ label, value, tone }: { label: string; value: ReactNode; tone?: 'brand' }) {
  return (
    <div className="flex min-w-0 flex-col-reverse items-center bg-surface px-3 py-3 text-center">
      <dt className="mt-0.5 text-micro font-medium text-ink3">{label}</dt>
      <dd className={cn('tnum text-heading font-bold', tone === 'brand' ? 'text-orange-ink' : 'text-ink')}>{value}</dd>
    </div>
  );
}

export const joinDot = (parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');
