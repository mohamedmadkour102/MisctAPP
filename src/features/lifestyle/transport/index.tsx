import type { RouteObject } from 'react-router-dom';
import { useFmt, useL, useT } from '@/i18n';
import { daysBetween } from '@/lib/time';
import type { AgendaItem, SectionSummary } from '../kit';
import { TransportHistoryScreen } from './HistoryScreen';
import { useBoard } from './hooks';
import { atMinute, minuteOfDay, progressAt } from './logic';
import { useTransport } from './store';
import { TrackScreen } from './TrackScreen';
import { TransportScreen } from './TransportScreen';

export const routes: RouteObject[] = [
  { path: '/lifestyle/transport', element: <TransportScreen /> },
  { path: '/lifestyle/transport/track', element: <TrackScreen /> },
  { path: '/lifestyle/transport/track/:tripId', element: <TrackScreen /> },
  { path: '/lifestyle/transport/history', element: <TransportHistoryScreen /> },
];

/** Where the bus is, or when the next one comes. Daily journeys stay out of the week's agenda. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const n = useTransport((s) => s.bus.number);
  const { board, now } = useBoard(30_000);

  let line = t('transport.summary.none');
  const live = board.live;
  const next = board.upcoming;
  if (live) {
    const p = progressAt(live, minuteOfDay(now));
    const time = fmt.time(atMinute(live.date, p.target.time));
    line = t(p.phase === 'approaching' ? 'transport.summary.onWayToYou' : 'transport.summary.onWay', { time });
  } else if (next) {
    const minute = next.dir === 'am' ? next.run[next.mine].time : next.start;
    const at = atMinute(next.date, minute);
    // Today and tomorrow by name; further out the weekday is enough for a small tile.
    const when = daysBetween(now, next.date) <= 1 ? fmt.when(at) : `${fmt.weekdayShort(at)} · ${fmt.time(at)}`;
    line = t(next.dir === 'am' ? 'transport.summary.pickup' : 'transport.summary.home', { n, when });
  }

  // Only a one-off change is worth a place in "This week".
  const agenda: AgendaItem[] = [...board.today, ...board.next]
    .filter((j) => j.place && (j.status === 'upcoming' || j.status === 'live'))
    .map((j) => ({
      id: `transport-${j.id}`,
      section: 'transport',
      title: t('transport.summary.dropoffAgenda', { place: L(j.place?.name) }),
      detail: L(j.run[j.mine].stop.name),
      at: atMinute(j.date, j.run[j.mine].time).toISOString(),
      link: '/lifestyle/transport',
    }));

  return { line, agenda };
}
