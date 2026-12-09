import { useNavigate } from 'react-router-dom';
import { Ban, Lightbulb, Lock, Salad, ShieldAlert } from 'lucide-react';
import { BarChart, Button, IconTile, ListGroup, ListRow, MeterRow, NavBar, Screen, SectionHeader, SkeletonCards, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useMoney } from '../kit';
import { useGuardian } from '../shared';
import { DishTile } from './shared';
import { favourites, habitWeeks, spendByDay, tipsFor, useFood, type HabitStats } from './store';

type Metric = 'balanced' | 'produce' | 'sugary' | 'fried';
/** For the first two more is better; for the last two less is. */
const METRICS: { key: Metric; more: boolean }[] = [
  { key: 'balanced', more: true },
  { key: 'produce', more: true },
  { key: 'sugary', more: false },
  { key: 'fried', more: false },
];

function toneOf(value: number, more: boolean): 'success' | 'cyan' | 'orange' | 'danger' {
  if (more) return value >= 70 ? 'success' : value >= 40 ? 'cyan' : 'orange';
  return value <= 20 ? 'success' : value <= 40 ? 'cyan' : 'danger';
}

function Meters({ current, previous }: { current: HabitStats; previous: HabitStats }) {
  const t = useT();
  return (
    <div className="rounded-card border border-line bg-surface px-4 py-2">
      {METRICS.map(({ key, more }) => {
        const delta = current[key] - previous[key];
        const hint = !previous.meals
          ? t('food.habits.noLast')
          : delta === 0
            ? t('food.habits.same', { last: previous[key] })
            : t(delta > 0 ? 'food.habits.up' : 'food.habits.down', { n: Math.abs(delta), last: previous[key] });
        return <MeterRow key={key} label={t(`food.habits.metric.${key}`)} value={current[key]} tone={toneOf(current[key], more)} hint={hint} />;
      })}
    </div>
  );
}

export function HabitsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const screen = useScreenState('life.food.habits');
  const state = useFood();
  const { current, previous } = habitWeeks(state);
  const hasHistory = state.orders.some((o) => o.status !== 'cancelled');
  const top = favourites(state);
  const tips = tipsFor(state, current);
  const days = spendByDay(state);

  return (
    <Screen bar={<NavBar title={t('food.habits.title')} fallback="/lifestyle/food" />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        {hasHistory ? (
          <>
            <section className="space-y-3">
              <SectionHeader title={t('food.habits.thisWeek')} />
              <p className="tnum text-caption text-ink3">{t('food.habits.basis', { count: current.meals })}</p>
              <Meters current={current} previous={previous} />
            </section>

            <section className="space-y-3">
              <SectionHeader title={t('food.habits.spend')} />
              <div className="rounded-card border border-line bg-surface p-4">
                <BarChart tone="orange" height={132} highlightLast data={days.map((d) => ({ label: fmt.weekdayShort(d.date), value: d.spend, display: money(d.spend) }))} />
                <p className="tnum mt-3 text-caption text-ink3">{t('food.habits.spendLine', { total: money(current.spend), limit: money(state.wallet.dailyLimit) })}</p>
              </div>
            </section>

            {top.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title={t('food.habits.favourites')} />
                <ListGroup>
                  {top.map(({ dish, times }) => (
                    <ListRow key={dish.id} leading={<DishTile dish={dish} />} title={L(dish.name)} meta={t('food.habits.times', { count: times })} />
                  ))}
                </ListGroup>
              </section>
            )}
          </>
        ) : (
          <section className="rounded-card border border-line bg-surface p-5 text-center">
            <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-tint-green text-success-ink">
              <Salad size={26} strokeWidth={1.75} aria-hidden />
            </span>
            <h2 className="text-heading font-bold text-ink">{t('food.habits.emptyTitle')}</h2>
            <p className="mx-auto mt-1.5 max-w-[320px] text-caption text-ink3">{t('food.habits.emptyBody')}</p>
            <Button className="mt-4" size="sm" variant="outline" onClick={() => navigate('/lifestyle/food/week')}>
              {t('food.habits.emptyAction')}
            </Button>
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('food.habits.tips')} />
          <ul className="space-y-3">
            {tips.map((tip) => (
              <li key={tip.id} className="flex items-start gap-3">
                <Lightbulb size={18} className="mt-0.5 shrink-0 text-warning-ink" aria-hidden />
                <p className="auto-dir min-w-0 flex-1 text-body text-ink2">{L(tip.text)}</p>
              </li>
            ))}
          </ul>
          <p className="text-caption text-ink3">{L(state.nutritionist)}</p>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('food.rules.title')} />
          <ListGroup>
            <ListRow leading={<IconTile icon={Lock} tone="slate" />} title={t('food.rules.limit')} subtitle={t('food.rules.limitHint', { name: guardian.name })} meta={money(state.wallet.dailyLimit)} />
            {state.blocked.map((category) => (
              <ListRow key={category} leading={<IconTile icon={Ban} tone="amber" />} title={t(`food.rules.blocked.${category}`)} subtitle={t('food.rules.blockedHint', { name: guardian.name })} />
            ))}
            {state.allergies.map((allergen) => (
              <ListRow key={allergen} leading={<IconTile icon={ShieldAlert} tone="red" />} title={t('food.rules.allergy', { what: t(`food.allergen.${allergen}`) })} subtitle={t('food.rules.allergyHint')} />
            ))}
          </ListGroup>
        </section>
      </StateSwitch>
    </Screen>
  );
}
