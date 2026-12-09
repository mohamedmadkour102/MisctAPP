import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Apple, Ban, CookingPot, Cookie, CupSoda, Citrus, Drumstick, GlassWater, Lock, Milk, Nut, Salad, Sandwich, Send, Soup, Star, Utensils, Wheat, Zap, type LucideIcon } from 'lucide-react';
import { Badge, BottomSheet, Button, IconTile, KeyValue, ListGroup, Notice, TextArea, cn, toast, useAction } from '@/components';
import type { Day } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey, parseDay } from '@/lib/time';
import { useMoney } from '../kit';
import { useParentRequestFor } from '../parent';
import { ParentRequestNote, useGuardian } from '../shared';
import { TOP_UPS, blockOf, dishesOf, orderingOpen, phaseOf, preorderFor, rateOrder, requestTopUp, useFood, type OrderPhase } from './store';
import type { Dish, DishIcon, Order } from './types';

/* ───────────── Dishes ───────────── */

const ICONS: Record<DishIcon, LucideIcon> = {
  chicken: Drumstick,
  pot: CookingPot,
  wrap: Sandwich,
  soup: Soup,
  salad: Salad,
  fruit: Apple,
  grain: Wheat,
  plate: Utensils,
  nut: Nut,
  cookie: Cookie,
  water: GlassWater,
  milk: Milk,
  juice: Citrus,
  can: CupSoda,
  energy: Zap,
};

type TileTone = 'amber' | 'green' | 'cyan' | 'slate' | 'red';
const toneOf = (dish: Dish): TileTone => (dish.kind === 'drink' ? 'cyan' : dish.produce && dish.kind === 'side' ? 'green' : dish.kind === 'main' ? 'amber' : 'slate');

export function DishTile({ dish, size = 40, blocked }: { dish: Dish; size?: number; blocked?: boolean }) {
  return <IconTile icon={ICONS[dish.icon]} tone={blocked ? 'red' : toneOf(dish)} size={size} />;
}

/** "620 kcal · Gluten, Dairy" — the allergens are always written out, never only colour. */
export function useDishFacts(): (dish: Dish) => string {
  const t = useT();
  return (dish) => {
    const kcal = t('food.kcal', { n: dish.kcal });
    return dish.allergens.length ? `${kcal} · ${dish.allergens.map((a) => t(`food.allergen.${a}`)).join(t('food.listJoin'))}` : `${kcal} · ${t('food.noAllergens')}`;
  };
}

/** Why a dish is not for this learner, as a badge that says so in words. */
export function BlockBadge({ dish }: { dish: Dish }) {
  const t = useT();
  const guardian = useGuardian();
  const block = useFood((s) => blockOf(s, dish));
  if (!block) return null;
  const Icon = block === 'allergy' ? Ban : Lock;
  // not a kit Badge: this label may wrap on a narrow screen or at large text sizes
  return (
    <span className={cn('inline-flex items-start gap-1.5 rounded-ctl px-2 py-1 text-micro font-semibold', block === 'allergy' ? 'bg-tint-red text-danger-ink' : 'bg-tint-amber text-warning-ink')}>
      <Icon size={12} className="mt-px shrink-0" aria-hidden />
      {block === 'allergy' ? t('food.notForYou') : t('food.blockedBy', { name: guardian.name })}
    </span>
  );
}

/** A dish on a menu: read-only (opens its sheet) or selectable inside the order composer. */
export function DishRow({ dish, onClick, selected, selectable, featured }: { dish: Dish; onClick?: () => void; selected?: boolean; selectable?: boolean; featured?: string }) {
  const L = useL();
  const money = useMoney();
  const facts = useDishFacts();
  const block = useFood((s) => blockOf(s, dish));
  const off = selectable && !!block;
  return (
    <button
      type="button"
      onClick={off ? undefined : onClick}
      aria-pressed={selectable ? !!selected : undefined}
      aria-disabled={off || undefined}
      className={cn('flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start', !off && 'press active:bg-sunken', selected && 'bg-tint-cyan')}
    >
      <DishTile dish={dish} blocked={block === 'allergy'} />
      <span className="min-w-0 flex-1">
        {featured && <span className="overline mb-0.5 block text-orange-ink">{featured}</span>}
        <span className="flex items-baseline gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 text-body font-medium', block ? 'text-ink3' : 'text-ink')}>{L(dish.name)}</span>
          <span className={cn('tnum shrink-0 text-caption font-semibold', block ? 'text-ink3' : 'text-ink')}>{money(dish.price)}</span>
        </span>
        <span className="tnum mt-0.5 block text-caption text-ink3">{facts(dish)}</span>
        {block && (
          <span className="mt-1.5 flex">
            <BlockBadge dish={dish} />
          </span>
        )}
      </span>
      {selectable && !off && (
        <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', selected ? 'border-navy bg-navy' : 'border-line2 bg-surface')} aria-hidden>
          {selected && <span className="h-2 w-2 rounded-full bg-white" />}
        </span>
      )}
    </button>
  );
}

/** Everything about one dish, and the way to order it. */
export function DishSheet({ dish, day, onClose }: { dish?: Dish; day: Day; onClose: () => void }) {
  return dish ? <DishBody dish={dish} day={day} onClose={onClose} /> : null;
}

function DishBody({ dish, day, onClose }: { dish: Dish; day: Day; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const block = useFood((s) => blockOf(s, dish));
  const ordered = useFood((s) => !!preorderFor(s, day));
  // today's kitchen may already be closed: offer the next day the dish can still be ordered for
  const open = orderingOpen(day);
  const canOrder = !block && open && !ordered;
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={L(dish.name)}
      subtitle={t(`food.kind.${dish.kind}`)}
      footer={
        canOrder ? (
          <Button
            block
            onClick={() => {
              onClose();
              navigate(`/lifestyle/food/week?day=${day}&pick=${dish.id}`);
            }}
          >
            {t('food.dish.order', { day: fmt.when(parseDay(day), false) })}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <DishTile dish={dish} size={56} blocked={block === 'allergy'} />
          <p className="auto-dir min-w-0 flex-1 text-body text-ink2">{L(dish.desc)}</p>
        </div>
        {block === 'allergy' && (
          <Notice tone="danger" icon={Ban} title={t('food.notForYou')}>
            {t('food.dish.allergyBody')}
          </Notice>
        )}
        {block === 'parent' && <BlockedByParent />}
        <ListGroup>
          <KeyValue label={t('food.dish.price')} value={<span className="tnum">{money(dish.price)}</span>} />
          <KeyValue label={t('food.dish.energy')} value={<span className="tnum">{t('food.kcal', { n: dish.kcal })}</span>} />
          <KeyValue label={t('food.dish.allergens')} value={dish.allergens.length ? dish.allergens.map((a) => t(`food.allergen.${a}`)).join(t('food.listJoin')) : t('food.noAllergens')} />
        </ListGroup>
        {!block && !canOrder && <p className="text-caption text-ink3">{ordered ? t('food.dish.alreadyOrdered') : t('food.dish.closed')}</p>}
      </div>
    </BottomSheet>
  );
}

function BlockedByParent() {
  const t = useT();
  const guardian = useGuardian();
  return (
    <Notice tone="warning" icon={Lock} title={t('food.blockedBy', { name: guardian.name })}>
      {t('food.dish.parentBody')}
    </Notice>
  );
}

/* ───────────── Orders ───────────── */

const PHASE_TONE: Record<OrderPhase, 'info' | 'brand' | 'success' | 'neutral'> = { upcoming: 'info', ready: 'brand', collected: 'success', cancelled: 'neutral' };

export function PhaseBadge({ order }: { order: Order }) {
  const t = useT();
  const phase = phaseOf(order);
  return <Badge tone={PHASE_TONE[phase]}>{t(`food.order.phase.${phase}`)}</Badge>;
}

/** "Chicken & rice, Fattoush, Orange juice" */
export function useOrderLine(): (order: Order) => string {
  const L = useL();
  const t = useT();
  const dishes = useFood((s) => s.dishes);
  return (order) =>
    order.items
      .map((id) => dishes.find((d) => d.id === id))
      .filter((d): d is Dish => !!d)
      .map((d) => L(d.short))
      .join(t('food.listJoin'));
}

/** The pick-up code as the cafeteria scans it. */
export function PickupSheet({ order, onClose }: { order?: Order; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const state = useFood();
  if (!order || !order.code) return null;
  const dishes = dishesOf(state, order.items);
  return (
    <BottomSheet open onClose={onClose} title={t('food.pickup.title')} subtitle={fmt.when(parseDay(order.day), false)}>
      <div className="space-y-4 pb-2">
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="rounded-card border border-line bg-white p-3">
            <QRCodeSVG value={`MISCT-CANTEEN:${order.id}:${order.code}`} size={168} level="M" title={t('food.pickup.qrLabel')} />
          </div>
          <p className="text-center">
            <span className="block text-caption text-ink3">{t('food.pickup.code')}</span>
            <bdi dir="ltr" className="tnum block text-display font-bold tracking-[0.2em] text-ink">
              {order.code}
            </bdi>
          </p>
        </div>
        <ListGroup>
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
          {dishes.map((dish) => (
            <KeyValue key={dish.id} label={L(dish.name)} value={<span className="tnum">{money(dish.price)}</span>} />
          ))}
          <KeyValue label={t('food.order.total')} value={<span className="tnum font-bold">{money(order.total)}</span>} />
        </ListGroup>
        <p className="text-center text-caption text-ink3">{t('food.pickup.hint')}</p>
      </div>
    </BottomSheet>
  );
}

/* ───────────── Rating a meal ───────────── */

export function Stars({ value, onChange, size = 16, className }: { value: number; onChange?: (v: number) => void; size?: number; className?: string }) {
  const t = useT();
  if (!onChange) {
    return (
      <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={t('food.rate.stars', { n: value })}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} className={n <= value ? 'text-orange' : 'text-line2'} fill={n <= value ? 'currentColor' : 'none'} aria-hidden />
        ))}
      </span>
    );
  }
  return (
    <div role="radiogroup" aria-label={t('food.rate.label')} className={cn('flex items-center justify-between', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t('food.rate.stars', { n })} onClick={() => onChange(n)} className="press grid h-12 w-12 place-items-center rounded-full active:bg-sunken">
          <Star size={30} strokeWidth={1.75} className={n <= value ? 'text-orange' : 'text-line2'} fill={n <= value ? 'currentColor' : 'none'} aria-hidden />
        </button>
      ))}
    </div>
  );
}

export function RateSheet({ order, onClose }: { order?: Order; onClose: () => void }) {
  return order ? <RateBody order={order} onClose={onClose} /> : null;
}

function RateBody({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const line = useOrderLine();
  const [rating, setRating] = useState(order.rating ?? 0);
  const [comment, setComment] = useState(order.comment ? L(order.comment) : '');
  const save = useAction(
    () => {
      rateOrder(order.id, rating, comment);
      onClose();
    },
    { success: t('food.rate.sent') },
  );
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t('food.rate.title')}
      subtitle={`${fmt.when(parseDay(order.day), false)} · ${line(order)}`}
      footer={
        <Button block icon={Send} flipIcon loading={save.pending} disabled={rating < 1} onClick={() => save.run()}>
          {t('food.rate.send')}
        </Button>
      }
    >
      <div className="space-y-4 pt-1">
        <Stars value={rating} onChange={setRating} className="mx-auto max-w-[300px]" />
        <TextArea label={t('food.rate.comment')} optional={t('common.optional')} placeholder={t('food.rate.placeholder')} maxLength={240} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
    </BottomSheet>
  );
}

/* ───────────── Asking for a top-up ───────────── */

/** The request to the parent that is still open, or was answered today. */
export function useTopUpRequest() {
  const request = useParentRequestFor('food', 'wallet', 'walletTopUp');
  if (!request) return undefined;
  if (request.status === 'pending' || request.status === 'declined') return request;
  if (request.status === 'approved' && request.decidedAt && dayKey(request.decidedAt) === dayKey(new Date())) return request;
  return undefined;
}

export function TopUpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <TopUpBody onClose={onClose} /> : null;
}

function TopUpBody({ onClose }: { onClose: () => void }) {
  const t = useT();
  const money = useMoney();
  const guardian = useGuardian();
  const balance = useFood((s) => s.wallet.balance);
  const [amount, setAmount] = useState(TOP_UPS[1]);
  const send = useAction(() => {
    requestTopUp(amount);
    toast(t('food.topUp.sent', { name: guardian.name }), { tone: 'success' });
    onClose();
  });
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t('food.topUp.title')}
      subtitle={t('food.topUp.subtitle', { balance: money(balance) })}
      footer={
        <Button block icon={Send} flipIcon loading={send.pending} onClick={() => send.run()}>
          {t('food.topUp.send', { amount: money(amount), name: guardian.name })}
        </Button>
      }
    >
      <div className="space-y-4 pt-1">
        <div role="radiogroup" aria-label={t('food.topUp.amount')} className="grid grid-cols-3 gap-2.5">
          {TOP_UPS.map((value) => {
            const on = value === amount;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setAmount(value)}
                className={cn('press min-h-[64px] rounded-card border px-2 py-3 text-center', on ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface text-ink')}
              >
                <span className="tnum block text-heading font-bold">{money(value)}</span>
                <span className={cn('tnum mt-0.5 block text-micro', on ? 'text-white/80' : 'text-ink3')}>{t('food.topUp.after', { balance: money(balance + value) })}</span>
              </button>
            );
          })}
        </div>
        <p className="text-caption text-ink3">{t('food.topUp.hint', { name: guardian.name })}</p>
      </div>
    </BottomSheet>
  );
}

/** Where the last top-up request stands, with nothing shown when there is none. */
export function TopUpNote() {
  const request = useTopUpRequest();
  return <ParentRequestNote request={request} />;
}
