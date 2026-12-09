import { useNavigate } from 'react-router-dom';
import { BookCheck, BookOpen, Bookmark, Check, Eye, Star } from 'lucide-react';
import { Avatar, Badge, ChevronEnd, ProgressBar, cn, type BadgeTone } from '@/components';
import type { Tone } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { Cover } from './art';
import { isWatch } from './store';
import type { Entry, ListStatus, Recommendation } from './types';

/** "108 pages" for things you read, "1 h 40 min" for things you watch. */
export function useLength(): (rec: Pick<Recommendation, 'type' | 'length'>) => string {
  const t = useT();
  const fmt = useFmt();
  return (rec) => (isWatch(rec) ? fmt.duration(rec.length * 60) : t('culture.pages', { count: rec.length }));
}

/** The teacher behind a recommendation, with the name already localised. */
export function useTeacher(id: string): { name: string; title: string; tone?: Tone } {
  const L = useL();
  const t = useT();
  const teacher = useDb((s) => s.teachers[id]);
  return teacher ? { name: L(teacher.name), title: L(teacher.title), tone: teacher.tone } : { name: t('common.teacher'), title: '' };
}

const STATUS_TONE: Record<ListStatus, BadgeTone> = { want: 'neutral', now: 'info', done: 'success' };
const STATUS_ICON = { want: Bookmark, now: BookOpen, done: Check } as const;

/** Where a recommendation stands on the learner's list, worded for reading or for watching. */
export function ListStatusBadge({ status, watch }: { status: ListStatus; watch: boolean }) {
  const t = useT();
  const Icon = status === 'now' && watch ? Eye : status === 'done' && !watch ? BookCheck : STATUS_ICON[status];
  return (
    <Badge tone={STATUS_TONE[status]} icon={Icon}>
      {t(`culture.status.${status === 'now' ? (watch ? 'watching' : 'reading') : status}`)}
    </Badge>
  );
}

/** Five stars: a rating to read, or to set when `onChange` is given. */
export function Stars({ value, onChange, size = 16, className }: { value: number; onChange?: (v: number) => void; size?: number; className?: string }) {
  const t = useT();
  if (!onChange) {
    return (
      <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={t('culture.reflect.stars', { n: value })}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} className={n <= value ? 'text-orange' : 'text-line2'} fill={n <= value ? 'currentColor' : 'none'} aria-hidden />
        ))}
      </span>
    );
  }
  return (
    <div role="radiogroup" aria-label={t('culture.reflect.rating')} className={cn('flex items-center justify-between', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t('culture.reflect.stars', { n })} onClick={() => onChange(n)} className="press grid h-12 w-12 place-items-center rounded-full active:bg-sunken">
          <Star size={30} strokeWidth={1.75} className={n <= value ? 'text-orange' : 'text-line2'} fill={n <= value ? 'currentColor' : 'none'} aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** One recommendation in a list: cover, what it is, who recommends it, and where it stands. */
export function RecRow({ rec, entry, isNew, showStatus = true }: { rec: Recommendation; entry?: Entry; isNew?: boolean; showStatus?: boolean }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const length = useLength();
  const teacher = useTeacher(rec.teacherId);
  const watch = isWatch(rec);
  return (
    <button type="button" onClick={() => navigate(`/lifestyle/culture/${rec.id}`)} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <Cover rec={rec} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 truncate text-body text-ink', isNew ? 'font-bold' : 'font-semibold')}>{L(rec.title)}</span>
          {isNew && <Badge tone="brand">{t('culture.new')}</Badge>}
        </span>
        <span className="tnum mt-0.5 block truncate text-caption text-ink3">
          {L(rec.creator)} · {t(`culture.type.${rec.type}`)} · {length(rec)}
        </span>
        {entry?.status === 'now' ? (
          <span className="mt-1.5 flex items-center gap-2">
            <ProgressBar value={(entry.progress / rec.length) * 100} className="flex-1" label={t('culture.progress.label')} />
            <span className="tnum shrink-0 text-micro font-semibold text-ink2">{fmt.pct((entry.progress / rec.length) * 100)}</span>
          </span>
        ) : entry?.status === 'done' ? (
          <span className="mt-1 flex items-center gap-2">
            {entry.rating ? <Stars value={entry.rating} size={13} /> : <ListStatusBadge status="done" watch={watch} />}
            {entry.finishedAt && <span className="tnum truncate text-micro text-ink3">{fmt.when(entry.finishedAt, false)}</span>}
          </span>
        ) : (
          <span className="mt-1 flex items-center gap-1.5">
            <Avatar name={teacher.name} tone={teacher.tone} size={20} />
            <span className="min-w-0 truncate text-micro font-medium text-ink2">{teacher.name}</span>
            {entry && showStatus && <ListStatusBadge status={entry.status} watch={watch} />}
          </span>
        )}
      </span>
      <ChevronEnd />
    </button>
  );
}
