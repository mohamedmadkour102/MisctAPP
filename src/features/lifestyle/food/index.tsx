import type { RouteObject } from 'react-router-dom';
import { useFmt, useL, useT } from '@/i18n';
import { DAY, dayKey, isSameDay } from '@/lib/time';
import { useMoney, type AgendaItem, type SectionSummary } from '../kit';
import { HabitsScreen } from './habits';
import { FoodScreen } from './root';
import { dishOf, dishesOf, menuDay, menuOf, phaseOf, useFood } from './store';
import { WalletScreen } from './wallet';
import { WeekScreen } from './week';

export const routes: RouteObject[] = [
  { path: '/lifestyle/food', element: <FoodScreen /> },
  { path: '/lifestyle/food/week', element: <WeekScreen /> },
  { path: '/lifestyle/food/wallet', element: <WalletScreen /> },
  { path: '/lifestyle/food/habits', element: <HabitsScreen /> },
];

/** What the Lifestyle hub shows for Food. */
export function useSummary(): SectionSummary {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const state = useFood();
  const now = new Date();
  const ms = now.getTime();
  const today = dayKey(now);

  // pre-ordered meals that are still to be picked up
  const waiting = state.orders
    .filter((o) => o.source === 'preorder' && o.pickupFrom && ['upcoming', 'ready'].includes(phaseOf(o, ms)))
    .sort((a, b) => ((a.pickupFrom ?? '') < (b.pickupFrom ?? '') ? -1 : 1));
  const todays = waiting.find((o) => o.day === today);

  const agenda: AgendaItem[] = waiting
    .filter((o) => new Date(o.pickupFrom ?? 0).getTime() <= ms + 7 * DAY)
    .slice(0, 4)
    .map((o) => ({
      id: o.id,
      section: 'food' as const,
      title: t('food.summary.meal', { what: L(dishesOf(state, o.items)[0]?.short) }),
      detail: t(`food.slot.${o.slot ?? 'lunch'}`),
      at: o.pickupFrom ?? o.placedAt,
      link: `/lifestyle/food/week?day=${o.day}`,
    }));

  const day = menuDay(now);
  const menu = menuOf(state, day);
  const dish = menu ? dishOf(state, menu.dishOfDay) : undefined;
  const balance = money(state.wallet.balance);
  let line: string;
  if (todays?.pickupFrom) line = t('food.summary.ready', { time: fmt.time(todays.pickupFrom), balance });
  else if (dish) line = t('food.summary.menu', { day: isSameDay(day, now) ? t('common.today') : fmt.weekdayShort(day), dish: L(dish.short), balance });
  else line = t('food.summary.wallet', { balance });

  return { line, badge: todays ? 1 : undefined, agenda };
}
