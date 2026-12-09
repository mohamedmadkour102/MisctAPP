import type { RouteObject } from 'react-router-dom';
import { useT } from '@/i18n';
import type { SectionSummary } from '../kit';
import { OfferScreen } from './OfferScreen';
import { PerksScreen } from './PerksScreen';
import { usePerks } from './store';

export const routes: RouteObject[] = [
  { path: '/lifestyle/perks', element: <PerksScreen /> },
  { path: '/lifestyle/perks/:id', element: <OfferScreen /> },
];

/** How many partner offers there are and how many the learner has not looked at yet. */
export function useSummary(): SectionSummary {
  const t = useT();
  const total = usePerks((s) => s.offers.length);
  const fresh = usePerks((s) => s.offers.reduce((n, o) => n + (s.seen.includes(o.id) ? 0 : 1), 0));
  const line = fresh > 0 ? `${t('perks.summary.offers', { count: total })} · ${t('perks.summary.new', { count: fresh })}` : t('perks.summary.offers', { count: total });
  return { line, badge: fresh || undefined, agenda: [] };
}
