import { Check, Star } from 'lucide-react';
import { Badge, cn } from '@/components';
import { useFmt, useT, type TFn } from '@/i18n';
import { daysBetween, isSameDay } from '@/lib/time';
import { useMoney } from '../kit';
import { ParentStatusBadge } from '../shared';
import type { TripStatus } from './store';
import type { Trip } from './types';

/** Whole days from today until a date (0 = today). */
export const daysUntil = (iso: string, now = new Date()) => daysBetween(now, new Date(iso));

/** "today" · "tomorrow" · "in 5 days" */
export function inDays(t: TFn, days: number): string {
  if (days <= 0) return t('travel.today');
  if (days === 1) return t('travel.tomorrow');
  return t('travel.inDays', { count: days });
}

/** "Mon, 14 Dec" or "Mon, 21 Dec – Tue, 22 Dec" */
export function useTripDates(): (trip: Trip) => string {
  const fmt = useFmt();
  return (trip) => (isSameDay(trip.startsAt, trip.endsAt) ? fmt.day(trip.startsAt) : `${fmt.day(trip.startsAt)} – ${fmt.day(trip.endsAt)}`);
}

/** "Free" or "JD 85.00" */
export function useCost(): (trip: Trip) => string {
  const t = useT();
  const money = useMoney();
  return (trip) => (trip.cost > 0 ? money(trip.cost) : t('travel.free'));
}

export function TripStatusBadge({ status }: { status: TripStatus }) {
  const t = useT();
  if (status === 'pending' || status === 'declined') return <ParentStatusBadge status={status} />;
  if (status === 'confirmed')
    return (
      <Badge tone="success" icon={Check}>
        {t('travel.status.confirmed')}
      </Badge>
    );
  if (status === 'open') return <Badge tone="brand">{t('travel.status.open')}</Badge>;
  return <Badge tone="neutral">{t(`travel.status.${status}`)}</Badge>;
}

/** Five stars; with `onRate` they are buttons. */
export function Stars({ value, onRate, size = 16 }: { value: number; onRate?: (n: number) => void; size?: number }) {
  const t = useT();
  const stars = [1, 2, 3, 4, 5];
  if (!onRate) {
    return (
      <span className="inline-flex shrink-0 items-center gap-0.5" role="img" aria-label={t('travel.rating.value', { n: value })}>
        {stars.map((n) => (
          <Star key={n} size={size} aria-hidden className={n <= value ? 'text-orange' : 'text-line2'} fill={n <= value ? 'currentColor' : 'none'} />
        ))}
      </span>
    );
  }
  return (
    <div className="flex items-center justify-between gap-1" role="radiogroup" aria-label={t('travel.rating.title')} dir="ltr">
      {stars.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={t('travel.rating.value', { n })} onClick={() => onRate(n)} className="press grid h-12 flex-1 place-items-center rounded-ctl active:bg-sunken">
          <Star size={size} aria-hidden className={cn(n <= value ? 'text-orange' : 'text-line2')} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}
