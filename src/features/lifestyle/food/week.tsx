import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Clock, HandCoins, Lock, QrCode, ShieldAlert, Star, Wallet } from 'lucide-react';
import { Button, Chip, ChipRow, Dialog, KeyValue, ListGroup, NavBar, Notice, Screen, SectionHeader, Segmented, SkeletonList, StateSwitch, StickyFooter, toast, useAction, useDisclosure, useScreenState } from '@/components';
import type { Day, ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey, parseDay } from '@/lib/time';
import { useMoney } from '../kit';
import { useGuardian } from '../shared';
import { DishRow, DishSheet, PhaseBadge, PickupSheet, RateSheet, Stars, TopUpNote, TopUpSheet, useTopUpRequest } from './shared';
import { blockOf, cancelOrder, checkOrder, cutoffOf, dishOf, dishesOf, menuOf, orderingOpen, phaseOf, placeOrder, preorderFor, schoolDays, slotWindow, spentOn, totalOf, useFood } from './store';
import type { Dish, DishKind, Order, PickupSlot } from './types';
import { DISH_KINDS } from './types';

type Choice = Partial<Record<DishKind, ID>>;

/* ───────────── An order that exists ───────────── */

function OrderView({ order, onShowCode, onRate }: { order: Order; onShowCode: () => void; onRate: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const state = useFood();
  const confirm = useDisclosure();
  const phase = phaseOf(order);
  const canCancel = phase === 'upcoming';
  const cancel = useAction(() => {
    confirm.hide();
    if (cancelOrder(order.id)) toast(t('food.order.cancelled', { amount: money(order.total) }), { tone: 'success' });
    else toast(t('food.order.cancelClosed', { time: fmt.time(cutoffOf(order.day)) }), { tone: 'danger' });
  });
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="overline">{t('food.order.title')}</h2>
        <PhaseBadge order={order} />
      </div>
      <ListGroup>
        {dishesOf(state, order.items).map((dish) => (
          <KeyValue key={dish.id} label={L(dish.name)} value={<span className="tnum">{money(dish.price)}</span>} />
        ))}
        <KeyValue label={t('food.order.total')} value={<span className="tnum font-bold">{money(order.total)}</span>} />
        {order.pickupFrom && order.pickupTo && (
          <KeyValue
            label={t(`food.slot.${order.slot ?? 'lunch'}`)}
            value={
              <span className="tnum">
                {fmt.time(order.pickupFrom)} – {fmt.time(order.pickupTo)}
              </span>
            }
          />
        )}
      </ListGroup>

      {phase === 'collected' ? (
        order.rating ? (
          <button type="button" onClick={onRate} className="press flex min-h-[48px] w-full items-center justify-between gap-3 rounded-card bg-tint-slate px-3.5 py-2.5 text-start">
            <span className="min-w-0">
              <span className="block text-caption font-semibold text-ink">{t('food.rate.yours')}</span>
              {order.comment && <span className="auto-dir mt-0.5 line-clamp-2 text-caption text-ink2">{L(order.comment)}</span>}
            </span>
            <Stars value={order.rating} />
          </button>
        ) : (
          <Button block variant="tonal" icon={Star} onClick={onRate}>
            {t('food.rate.title')}
          </Button>
        )
      ) : (
        <>
          <p className="tnum flex items-start gap-2 text-caption text-ink3">
            <Clock size={14} className="mt-0.5 shrink-0" aria-hidden />
            {canCancel ? t('food.order.cancelUntil', { when: fmt.when(cutoffOf(order.day)) }) : t('food.order.cancelClosed', { time: fmt.time(cutoffOf(order.day)) })}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="outline" disabled={!canCancel} loading={cancel.pending} onClick={confirm.show}>
              {t('food.order.cancel')}
            </Button>
            <Button variant="tonal" icon={QrCode} onClick={onShowCode}>
              {t('food.pickup.show')}
            </Button>
          </div>
        </>
      )}
      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        title={t('food.order.cancelTitle')}
        body={t('food.order.cancelBody', { amount: money(order.total) })}
        tone="danger"
        confirmLabel={t('food.order.cancel')}
        cancelLabel={t('food.order.keep')}
        onConfirm={() => cancel.run()}
        loading={cancel.pending}
      />
    </section>
  );
}

/* ───────────── Screen ───────────── */

export function WeekScreen() {
  const t = useT();
  const fmt = useFmt();
  const money = useMoney();
  const guardian = useGuardian();
  const screen = useScreenState('life.food.week');
  const [params] = useSearchParams();
  const state = useFood();
  const request = useTopUpRequest();
  const topUp = useDisclosure();
  const pay = useDisclosure();

  const days = useMemo(() => schoolDays(5).map((d) => dayKey(d)), []);
  const wanted = params.get('day');
  const picked = params.get('pick');
  const [day, setDay] = useState<Day>(() => (wanted && (days.includes(wanted) || state.orders.some((o) => o.day === wanted)) ? wanted : (days.find((d) => orderingOpen(d) && !preorderFor(state, d)) ?? days[0])));
  const [choice, setChoice] = useState<Choice>(() => {
    const dish = picked ? dishOf(state, picked) : undefined;
    return dish && !blockOf(state, dish) ? { [dish.kind]: dish.id } : {};
  });
  const [slot, setSlot] = useState<PickupSlot>('lunch');
  const [detail, setDetail] = useState<Dish>();
  const [codeFor, setCodeFor] = useState<string>();
  const [rateFor, setRateFor] = useState<string>();

  const date = parseDay(day);
  const menu = menuOf(state, date);
  const order = preorderFor(state, day);
  const open = orderingOpen(day);
  const composing = !order && open && !!menu;

  const chosen = DISH_KINDS.map((k) => choice[k]).filter((id): id is ID => !!id);
  const total = totalOf(state, chosen);
  const kcal = dishesOf(state, chosen).reduce((n, d) => n + d.kcal, 0);
  const check = checkOrder(state, day, total);
  const limitLeft = Math.max(0, state.wallet.dailyLimit - spentOn(state, day));
  const find = (id?: string) => (id ? state.orders.find((o) => o.id === id) : undefined);

  const groups: { kind: DishKind; ids: ID[] }[] = menu && days.includes(day)
    ? [
        { kind: 'main', ids: [menu.dishOfDay, ...menu.mains.filter((id) => id !== menu.dishOfDay)] },
        { kind: 'side', ids: menu.sides },
        { kind: 'drink', ids: state.drinks },
      ]
    : [];

  const changeDay = (next: Day) => {
    setDay(next);
    setChoice({});
  };
  const toggle = (dish: Dish) => setChoice((c) => ({ ...c, [dish.kind]: c[dish.kind] === dish.id ? undefined : dish.id }));

  const place = useAction(() => {
    pay.hide();
    const placed = placeOrder(day, chosen, slot);
    if (!placed) {
      toast(t('food.order.failed'), { tone: 'danger' });
      return;
    }
    setChoice({});
    setCodeFor(placed.id);
    toast(t('food.order.placed', { name: guardian.name }), { tone: 'success' });
  });

  let footer: ReactNode = null;
  if (screen.state === 'ready' && composing) {
    const needsMoney = chosen.length > 0 && !check.ok && check.reason === 'balance';
    footer = (
      <StickyFooter>
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-caption text-ink3">{t('food.order.total')}</p>
            <p className="tnum truncate text-micro text-ink3">{chosen.length ? t('food.kcal', { n: fmt.num(kcal) }) : t('food.week.chooseHint')}</p>
          </div>
          <p className="tnum text-title font-bold text-ink">{money(total)}</p>
        </div>
        {needsMoney && request?.status !== 'pending' ? (
          <Button block icon={HandCoins} onClick={topUp.show}>
            {t('food.topUp.ask', { name: guardian.name })}
          </Button>
        ) : (
          <Button block icon={Wallet} disabled={!chosen.length || !check.ok} loading={place.pending} onClick={pay.show}>
            {chosen.length ? t('food.order.pay', { amount: money(total) }) : t('food.order.payEmpty')}
          </Button>
        )}
      </StickyFooter>
    );
  }

  return (
    <Screen bar={<NavBar title={t('food.week.title')} fallback="/lifestyle/food" />} footer={footer}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />}>
        <ChipRow className="-my-1.5">
          {days.map((d) => (
            <Chip key={d} selected={d === day} onClick={() => changeDay(d)} icon={preorderFor(state, d) ? Check : undefined}>
              <span className="tnum">{fmt.when(parseDay(d), false)}</span>
            </Chip>
          ))}
        </ChipRow>

        {order && <OrderView order={order} onShowCode={() => setCodeFor(order.id)} onRate={() => setRateFor(order.id)} />}

        {!order && !open && (
          <Notice tone="info" icon={Lock} title={t('food.week.closedTitle', { time: fmt.time(cutoffOf(day)) })}>
            {t('food.week.closedBody')}
          </Notice>
        )}

        {composing && (
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-caption text-ink2">
              <span className="tnum">{t('food.week.walletLine', { balance: money(state.wallet.balance) })}</span>
              <span className="tnum">{t('food.week.limitLine', { left: money(limitLeft) })}</span>
            </div>
            {state.allergies.includes('peanuts') && (
              <p className="flex items-start gap-2 text-caption text-ink2">
                <ShieldAlert size={15} className="mt-0.5 shrink-0 text-danger-ink" aria-hidden />
                {t('food.menu.allergyLine')}
              </p>
            )}
          </section>
        )}

        {groups.map((group) => (
          <section key={group.kind} className="space-y-3">
            <SectionHeader title={t(`food.kinds.${group.kind}`)} />
            <ListGroup>
              {dishesOf(state, group.ids).map((dish) => (
                <DishRow
                  key={dish.id}
                  dish={dish}
                  selectable={composing}
                  selected={composing && choice[dish.kind] === dish.id}
                  featured={menu && dish.id === menu.dishOfDay ? t('food.menu.dishOfDay') : undefined}
                  onClick={() => (composing ? toggle(dish) : setDetail(dish))}
                />
              ))}
            </ListGroup>
          </section>
        ))}

        {composing && (
          <section className="space-y-3">
            <SectionHeader title={t('food.week.pickup')} />
            <Segmented
              className="w-full"
              items={(['break', 'lunch'] as PickupSlot[]).map((s) => ({ value: s, label: `${t(`food.slotShort.${s}`)} ${fmt.time(slotWindow(day, s).from)}` }))}
              value={slot}
              onChange={setSlot}
            />
            {chosen.length > 0 && !check.ok && check.reason === 'limit' && (
              <Notice tone="warning" icon={Lock} title={t('food.week.limitTitle', { name: guardian.name, limit: money(state.wallet.dailyLimit) })}>
                {t('food.week.limitBody', { left: money(check.left), total: money(total) })}
              </Notice>
            )}
            {chosen.length > 0 && !check.ok && check.reason === 'balance' && (
              <>
                <Notice tone="warning" icon={Wallet} title={t('food.week.balanceTitle')}>
                  {t('food.week.balanceBody', { short: money(check.short), balance: money(state.wallet.balance) })}
                </Notice>
                <TopUpNote />
              </>
            )}
          </section>
        )}
      </StateSwitch>

      <Dialog
        open={pay.open}
        onClose={pay.hide}
        title={t('food.order.payTitle', { amount: money(total) })}
        body={t('food.order.payBody', { day: fmt.when(date, false), after: money(Math.max(0, state.wallet.balance - total)), name: guardian.name })}
        icon={Wallet}
        confirmLabel={t('food.order.payConfirm')}
        onConfirm={() => place.run()}
        loading={place.pending}
      />
      <DishSheet dish={detail} day={day} onClose={() => setDetail(undefined)} />
      <PickupSheet order={find(codeFor)} onClose={() => setCodeFor(undefined)} />
      <RateSheet order={find(rateFor)} onClose={() => setRateFor(undefined)} />
      <TopUpSheet open={topUp.open} onClose={topUp.hide} />
    </Screen>
  );
}
