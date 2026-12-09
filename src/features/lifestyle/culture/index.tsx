import type { RouteObject } from 'react-router-dom';
import { useFmt, useL, useT } from '@/i18n';
import { DAY } from '@/lib/time';
import type { AgendaItem, SectionSummary } from '../kit';
import { RecommendationScreen } from './detail';
import { MyListScreen } from './list';
import { CultureScreen } from './root';
import { eventEnded, isUnseen, isWatch, useCulture } from './store';

export const routes: RouteObject[] = [
  { path: '/lifestyle/culture', element: <CultureScreen /> },
  { path: '/lifestyle/culture/list', element: <MyListScreen /> },
  { path: '/lifestyle/culture/:id', element: <RecommendationScreen /> },
];

/** What the Lifestyle hub shows for Culture. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const state = useCulture();
  const now = Date.now();
  const soon = now + 7 * DAY;

  const unseen = state.recs.filter((r) => isUnseen(state, r, now)).length;
  const current = state.recs.find((r) => state.entries[r.id]?.status === 'now');
  const booked = state.events.filter((e) => e.going && !eventEnded(e, now)).sort((a, b) => (a.at < b.at ? -1 : 1));

  const agenda: AgendaItem[] = booked
    .filter((e) => new Date(e.at).getTime() <= soon)
    .map((e) => ({ id: e.id, section: 'culture' as const, title: L(e.title), detail: L(e.venue), at: e.at, link: `/lifestyle/culture?event=${e.id}` }));
  for (const [recId, hold] of Object.entries(state.reservations)) {
    const due = new Date(hold.pickupBy).getTime();
    const rec = state.recs.find((r) => r.id === recId);
    if (!rec || due < now || due > soon) continue;
    agenda.push({ id: `hold-${recId}`, section: 'culture', title: t('culture.summary.pickup', { title: L(rec.title) }), detail: t('culture.library.title'), at: hold.pickupBy, link: `/lifestyle/culture/${recId}` });
  }
  agenda.sort((a, b) => (a.at < b.at ? -1 : 1));

  let line: string;
  if (current) line = t(isWatch(current) ? 'culture.summary.watching' : 'culture.summary.reading', { title: L(current.title) });
  else if (unseen) line = t('culture.summary.newPicks', { count: unseen });
  else if (booked[0]) line = t('culture.summary.next', { what: t(`culture.events.kind.${booked[0].kind}`), when: fmt.when(booked[0].at) });
  else line = t('culture.summary.picks', { count: state.recs.length });

  return { line, badge: unseen || undefined, agenda: agenda.slice(0, 4) };
}
