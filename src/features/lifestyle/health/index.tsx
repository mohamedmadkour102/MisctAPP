import { useMemo } from 'react';
import type { RouteObject } from 'react-router-dom';
import { useFmt, useL, useT } from '@/i18n';
import type { AgendaItem, SectionSummary } from '../kit';
import { useParentLink } from '../parent';
import { DocumentsScreen } from './documents';
import { MeasurementsScreen } from './measurements';
import { HabitsScreen } from './plan';
import { HealthHome } from './root';
import { dueItems, useHealth, type DueItem } from './store';
import { VaccinationsScreen } from './vaccinations';
import { VisitsScreen } from './visits';

export const routes: RouteObject[] = [
  { path: '/lifestyle/health', element: <HealthHome /> },
  { path: '/lifestyle/health/vaccinations', element: <VaccinationsScreen /> },
  { path: '/lifestyle/health/visits', element: <VisitsScreen /> },
  { path: '/lifestyle/health/measurements', element: <MeasurementsScreen /> },
  { path: '/lifestyle/health/documents', element: <DocumentsScreen /> },
  { path: '/lifestyle/health/plan', element: <HabitsScreen /> },
];

const WEEK_MS = 7 * 24 * 60 * 60_000;
const linkOf: Record<DueItem['kind'], string> = {
  appointment: '/lifestyle/health/visits',
  vaccine: '/lifestyle/health/vaccinations',
  screening: '/lifestyle/health/measurements',
};

/** What the Lifestyle hub shows for Health: the next thing due, consents still to ask for, the week. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const state = useHealth();
  const requests = useParentLink((s) => s.requests);
  return useMemo(() => {
    const now = Date.now();
    const due = dueItems(state, now);
    const first = due[0];
    const asked = (id: string) => requests.some((r) => r.area === 'health' && r.kind === 'vaccineConsent' && r.refId === id && r.status === 'pending');
    // a vaccine waits for the learner until the consent request has been sent
    const badge = due.filter((d) => d.kind === 'vaccine' && d.needsConsent && !asked(d.id) && new Date(d.at).getTime() < now + 30 * 24 * 60 * 60_000).length;
    const agenda: AgendaItem[] = due
      .filter((d) => new Date(d.at).getTime() < now + WEEK_MS)
      .slice(0, 4)
      .map((d) => ({ id: `health-${d.key}`, section: 'health', title: L(d.title), detail: L(d.place), at: d.at, link: linkOf[d.kind] }));

    let line = t('health.summary.clear');
    if (first?.kind === 'appointment') line = t('health.summary.appointment', { when: fmt.when(first.at) });
    else if (first?.kind === 'vaccine') line = t(first.needsConsent ? 'health.summary.vaccineDue' : 'health.summary.vaccineBooked', { when: fmt.day(first.at) });
    else if (first?.kind === 'screening') line = t('health.summary.screening', { what: L(first.title), when: fmt.day(first.at) });

    return { line, badge: badge || undefined, agenda };
  }, [state, requests, t, L, fmt]);
}
