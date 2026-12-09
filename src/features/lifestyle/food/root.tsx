import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Clock, HandCoins, QrCode, Salad, ShieldAlert, Star, Wallet } from 'lucide-react';
import {
  Button,
  Card,
  ChevronEnd,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useT } from '@/i18n';
import { dayKey, isSameDay, parseDay } from '@/lib/time';
import { useMoney } from '../kit';
import { ParentStrip, useGuardian } from '../shared';
import { DishRow, DishSheet, PhaseBadge, PickupSheet, RateSheet, Stars, TopUpNote, TopUpSheet, useOrderLine, useTopUpRequest } from './shared';
import { dishesOf, habitWeeks, mealToRate, menuDay, menuOf, phaseOf, preorderFor, spentOn, useFood } from './store';
import type { Dish, DishKind, Order } from './types';

/** The cheapest thing on the menu: below this the wallet buys nothing. */
const MIN_USEFUL = 0.35;

/* ───────────── Wallet, in one line ───────────── */

function WalletStrip({ onTopUp }: { onTopUp: () => void }) {
  const t = useT();
  const money = useMoney();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const wallet = useFood((s) => s.wallet);
  const spent = useFood((s) => spentOn(s, dayKey(new Date())));
  const request = useTopUpRequest();
  const left = Math.max(0, wallet.dailyLimit - spent);
  const empty = wallet.balance < MIN_USEFUL;
  return (
    <section className="space-y-3">
      <button type="button" onClick={() => navigate('/lifestyle/food/wallet')} className="press flex w-full items-center gap-3 rounded-card border border-line bg-surface p-4 text-start active:bg-sunken">
        <IconTile icon={Wallet} tone={empty ? 'slate' : 'amber'} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-caption text-ink3">{t('food.wallet.title')}</span>
          <span className="tnum block text-display font-bold text-ink">{money(wallet.balance)}</span>
        </span>
        <span className="shrink-0 text-end">
          <span className="block text-micro text-ink3">{t('food.wallet.leftToday')}</span>
          <span className="tnum block text-caption font-semibold text-ink">{money(left)}</span>
        </span>
        <ChevronEnd />
      </button>
      {request ? (
        <TopUpNote />
      ) : wallet.balance < 1 ? (
        <Notice
          tone="warning"
          icon={HandCoins}
          title={t(empty ? 'food.wallet.emptyTitle' : 'food.wallet.lowTitle')}
          action={
            <Button size="sm" variant="ghost" onClick={onTopUp}>
              {t('food.topUp.short')}
            </Button>
          }
        >
          {t('food.wallet.emptyBody', { name: guardian.name })}
        </Notice>
      ) : null}
    </section>
  );
}

/* ───────────── The order for the day ───────────── */

function OrderCard({ order, onShowCode, onRate }: { order: Order; onShowCode: () => void; onRate: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const line = useOrderLine();
  const phase = phaseOf(order);
  return (
    <Card padded={false}>
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="overline">{t('food.order.yours', { day: fmt.when(parseDay(order.day), false) })}</p>
          <PhaseBadge order={order} />
        </div>
        <p className="auto-dir mt-2 text-heading font-bold text-ink">{line(order)}</p>
        {order.pickupFrom && order.pickupTo && (
          <p className="tnum mt-1.5 flex items-center gap-1.5 text-caption text-ink2">
            <Clock size={14} className="shrink-0" aria-hidden />
            <span>
              {t(`food.slot.${order.slot ?? 'lunch'}`)} · {fmt.time(order.pickupFrom)} – {fmt.time(order.pickupTo)} · {money(order.total)}
            </span>
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5 border-t border-line p-3">
        {phase === 'collected' ? (
          <>
            <Button size="sm" variant="outline" onClick={() => navigate(`/lifestyle/food/week?day=${order.day}`)}>
              {t('common.details')}
            </Button>
            {order.rating ? (
              <span className="flex items-center justify-center">
                <Stars value={order.rating} />
              </span>
            ) : (
              <Button size="sm" variant="tonal" icon={Star} onClick={onRate}>
                {t('food.rate.short')}
              </Button>
            )}
          </>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => navigate(`/lifestyle/food/week?day=${order.day}`)}>
              {t('food.order.manage')}
            </Button>
            <Button size="sm" variant="tonal" icon={QrCode} onClick={onShowCode}>
              {t('food.pickup.show')}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

/* ───────────── Root ───────────── */

export function FoodScreen() {
  const t = useT();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const screen = useScreenState('life.food.root');
  const state = useFood();
  const request = useTopUpRequest();
  const topUp = useDisclosure();
  const [kind, setKind] = useState<DishKind>('main');
  const [dish, setDish] = useState<Dish>();
  const [codeFor, setCodeFor] = useState<string>();
  const [rateFor, setRateFor] = useState<string>();

  const now = new Date();
  const day = menuDay(now);
  const dayStr = dayKey(day);
  const today = isSameDay(day, now);
  const menu = menuOf(state, day);
  const order = preorderFor(state, dayStr);
  const toRate = mealToRate(state);
  const habits = habitWeeks(state, now).current;
  const allergic = state.allergies.includes('peanuts');

  const ids = !menu ? [] : kind === 'main' ? [menu.dishOfDay, ...menu.mains.filter((id) => id !== menu.dishOfDay)] : kind === 'side' ? menu.sides : state.drinks;
  const dishes = dishesOf(state, ids);
  const find = (id?: string) => (id ? state.orders.find((o) => o.id === id) : undefined);

  // With an empty wallet the first useful thing is to ask for money, not to browse an order form.
  const askFirst = state.wallet.balance < MIN_USEFUL && request?.status !== 'pending';

  return (
    <Screen
      bar={<NavBar title={t('food.title')} fallback="/lifestyle" actions={<IconButton icon={Wallet} label={t('food.wallet.title')} onClick={() => navigate('/lifestyle/food/wallet')} />} />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            {askFirst ? (
              <Button block icon={HandCoins} onClick={topUp.show}>
                {t('food.topUp.ask', { name: guardian.name })}
              </Button>
            ) : (
              <Button block icon={CalendarPlus} onClick={() => navigate('/lifestyle/food/week')}>
                {t('food.week.preorder')}
              </Button>
            )}
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <WalletStrip onTopUp={topUp.show} />

        {order && <OrderCard order={order} onShowCode={() => setCodeFor(order.id)} onRate={() => setRateFor(order.id)} />}

        {toRate && toRate.id !== order?.id && (
          <ListGroup>
            <ListRow leading={<IconTile icon={Star} tone="orange" />} title={t('food.rate.prompt', { day: fmt.when(parseDay(toRate.day), false) })} subtitle={t('food.rate.promptHint')} chevron onClick={() => setRateFor(toRate.id)} />
          </ListGroup>
        )}

        <section className="space-y-3">
          <SectionHeader title={today ? t('food.menu.today') : t('food.menu.onDay', { day: fmt.when(day, false) })} action={t('food.week.short')} onAction={() => navigate('/lifestyle/food/week')} />
          {allergic && (
            <p className="flex items-start gap-2 text-caption text-ink2">
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-danger-ink" aria-hidden />
              {t('food.menu.allergyLine')}
            </p>
          )}
          <Segmented
            className="w-full"
            items={[
              { value: 'main', label: t('food.kinds.main') },
              { value: 'side', label: t('food.kinds.side') },
              { value: 'drink', label: t('food.kinds.drink') },
            ]}
            value={kind}
            onChange={setKind}
          />
          <ListGroup>
            {dishes.map((d) => (
              <DishRow key={d.id} dish={d} featured={menu && d.id === menu.dishOfDay ? t('food.menu.dishOfDay') : undefined} onClick={() => setDish(d)} />
            ))}
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('food.more')} />
          <ListGroup>
            <ListRow
              leading={<IconTile icon={Salad} tone="green" />}
              title={t('food.habits.title')}
              subtitle={habits.meals ? t('food.habits.headline', { pct: fmt.pct(habits.balanced) }) : t('food.habits.emptyShort')}
              chevron
              onClick={() => navigate('/lifestyle/food/habits')}
            />
            <ListRow
              leading={<IconTile icon={Wallet} tone="amber" />}
              title={t('food.wallet.title')}
              subtitle={<span className="tnum">{t('food.wallet.limitLine', { limit: money(state.wallet.dailyLimit), name: guardian.name })}</span>}
              chevron
              onClick={() => navigate('/lifestyle/food/wallet')}
            />
          </ListGroup>
        </section>

        <ParentStrip what={t('food.parentNote')} />
      </StateSwitch>

      <DishSheet dish={dish} day={dayStr} onClose={() => setDish(undefined)} />
      <PickupSheet order={find(codeFor)} onClose={() => setCodeFor(undefined)} />
      <RateSheet order={find(rateFor)} onClose={() => setRateFor(undefined)} />
      <TopUpSheet open={topUp.open} onClose={topUp.hide} />
    </Screen>
  );
}
