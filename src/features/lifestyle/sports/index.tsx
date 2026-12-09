import { useMemo } from 'react';
import type { RouteObject } from 'react-router-dom';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey } from '@/lib/time';
import type { AgendaItem, SectionSummary } from '../kit';
import { FitnessScreen } from './fitness';
import { MatchesScreen } from './matches';
import { PlanScreen } from './plan';
import { ProgramScreen, ProgramsScreen } from './programs';
import { SportsHome } from './root';
import { WEEK_MS, upcomingItems, useSports } from './store';

export const routes: RouteObject[] = [
  { path: '/lifestyle/sports', element: <SportsHome /> },
  { path: '/lifestyle/sports/plan', element: <PlanScreen /> },
  { path: '/lifestyle/sports/programs', element: <ProgramsScreen /> },
  { path: '/lifestyle/sports/programs/:id', element: <ProgramScreen /> },
  { path: '/lifestyle/sports/matches', element: <MatchesScreen /> },
  { path: '/lifestyle/sports/fitness', element: <FitnessScreen /> },
];

/** What the Lifestyle hub shows for Sports: the next session, answers still owed today, the week. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const state = useSports();
  return useMemo(() => {
    const now = Date.now();
    const today = dayKey(new Date(now));
    const week = upcomingItems(state, now).filter((i) => new Date(i.at).getTime() < now + WEEK_MS);
    const next = week[0];
    const badge = week.filter((i) => i.answerable && !i.answer && dayKey(i.at) === today).length;
    // timetabled PE lessons only make the hub's week when there is nothing else to show
    const chosen = week.filter((i) => i.kind !== 'pe' && !(i.answer && !i.answer.going));
    const agenda: AgendaItem[] = (chosen.length ? chosen : week.slice(0, 1)).slice(0, 4).map((i) => ({
      id: `sports-${i.key}`,
      section: 'sports',
      title: L(i.title),
      detail: L(i.place),
      at: i.at,
      link: i.kind === 'match' ? '/lifestyle/sports/matches' : '/lifestyle/sports',
    }));
    return {
      line: next ? t('sports.summary.next', { what: L(next.short), when: fmt.when(next.at) }) : t('sports.summary.none'),
      badge: badge || undefined,
      agenda,
    };
  }, [state, t, L, fmt]);
}
