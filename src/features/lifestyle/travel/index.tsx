import { useMemo } from 'react';
import type { RouteObject } from 'react-router-dom';
import { useL, useT } from '@/i18n';
import type { AgendaItem, SectionSummary } from '../kit';
import { useParentLink } from '../parent';
import { daysUntil, inDays } from './shared';
import { missingFor, tripPath, tripStatus, useTravel } from './store';
import { TravelScreen } from './TravelScreen';
import { TripScreen } from './TripScreen';

export const routes: RouteObject[] = [
  { path: '/lifestyle/travel', element: <TravelScreen /> },
  { path: '/lifestyle/travel/:id', element: <TripScreen /> },
];

/** The next confirmed trip, or how many the learner could still join. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const trips = useTravel((s) => s.trips);
  const requests = useParentLink((s) => s.requests);

  return useMemo(() => {
    const now = new Date();
    const going = trips.filter((trip) => trip.state === 'confirmed' && new Date(trip.endsAt).getTime() > now.getTime()).sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1));
    const next = going[0];
    const joinable = trips.filter((trip) => {
      const status = tripStatus(
        trip,
        requests.find((r) => r.area === 'travel' && r.kind === 'tripConsent' && r.refId === trip.id),
        now,
      );
      return status === 'open' || status === 'declined';
    }).length;

    const line = next ? `${L(next.short)} · ${inDays(t, daysUntil(next.startsAt, now))}` : joinable > 0 ? t('travel.summary.open', { count: joinable }) : t('travel.summary.none');
    const badge = going.reduce((n, trip) => n + (missingFor(trip).passport ? 1 : 0), 0);
    const agenda: AgendaItem[] = going
      .filter((trip) => {
        const d = daysUntil(trip.startsAt, now);
        return d >= 0 && d <= 7;
      })
      .slice(0, 4)
      .map((trip) => ({ id: `travel-${trip.id}`, section: 'travel', title: L(trip.title), detail: L(trip.meetingPoint), at: trip.startsAt, link: tripPath(trip.id) }));

    return { line, badge: badge || undefined, agenda };
  }, [trips, requests, t, L]);
}
