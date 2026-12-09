import type { Day, ID } from '@/data/types';
import { uid } from '@/lib/ids';
import { DAY, addDays, dayKey, parseDay, startOfDay } from '@/lib/time';
import { createLifeStore, formatMoney } from '../kit';
import { askParent, onParentDecision, tellParent } from '../parent';
import { CUTOFF, SLOTS, isSchoolDay, round2, seedFood } from './seed';
import type { DayMenu, Dish, FoodState, Order, PickupSlot, Tip } from './types';

/**
 * Food — the cafeteria menu, pre-orders, the canteen wallet the parent tops up, and what the
 * purchases say about the learner's eating habits. Screens only read; every change goes through
 * the functions below, and the wallet balance always equals the sum of its transactions.
 */

const store = createLifeStore<FoodState>('food', 1, seedFood);
export const useFood = store.use;

const nowIso = () => new Date().toISOString();

/* ───────────── Days and menus ───────────── */

/** The next `n` school days, starting today when today is one. */
export function schoolDays(n = 5, from = new Date()): Date[] {
  const out: Date[] = [];
  for (let d = startOfDay(from); out.length < n; d = addDays(d, 1)) if (isSchoolDay(d)) out.push(d);
  return out;
}

/** The day whose menu matters now: today, or the next school day at a weekend. */
export const menuDay = (from = new Date()): Date => schoolDays(1, from)[0];

export const menuOf = (s: FoodState, date: Date): DayMenu | undefined => (isSchoolDay(date) ? s.week[date.getDay()] : undefined);
export const dishOf = (s: FoodState, id: ID): Dish | undefined => s.dishes.find((d) => d.id === id);
export const dishesOf = (s: FoodState, ids: ID[]): Dish[] => ids.map((id) => dishOf(s, id)).filter((d): d is Dish => !!d);

const at = (day: Day, time: string): Date => {
  const d = parseDay(day);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};
/** Until when a pre-order for this day can be placed or cancelled. */
export const cutoffOf = (day: Day): Date => at(day, CUTOFF);
export const orderingOpen = (day: Day, now = Date.now()) => now < cutoffOf(day).getTime();
export const slotWindow = (day: Day, slot: PickupSlot) => ({ from: at(day, SLOTS[slot].from), to: at(day, SLOTS[slot].to) });

/* ───────────── Orders ───────────── */

/** Where an order stands right now. The cafeteria marks nothing by hand: time moves it along. */
export type OrderPhase = 'upcoming' | 'ready' | 'collected' | 'cancelled';
export function phaseOf(order: Order, now = Date.now()): OrderPhase {
  if (order.status !== 'placed') return order.status;
  if (order.pickupTo && now > new Date(order.pickupTo).getTime()) return 'collected';
  return now >= cutoffOf(order.day).getTime() ? 'ready' : 'upcoming';
}

export const preorderFor = (s: FoodState, day: Day): Order | undefined => s.orders.find((o) => o.day === day && o.source === 'preorder' && o.status !== 'cancelled');
export const spentOn = (s: FoodState, day: Day): number => round2(s.orders.reduce((n, o) => n + (o.day === day && o.status !== 'cancelled' ? o.total : 0), 0));
export const totalOf = (s: FoodState, ids: ID[]): number => round2(dishesOf(s, ids).reduce((n, d) => n + d.price, 0));

/** Why the learner cannot have a dish: his allergy, or a category the parent blocked. */
export function blockOf(s: FoodState, dish: Dish): 'allergy' | 'parent' | undefined {
  if (dish.allergens.some((a) => s.allergies.includes(a))) return 'allergy';
  if (dish.category && s.blocked.includes(dish.category)) return 'parent';
  return undefined;
}

export type OrderCheck = { ok: true } | { ok: false; reason: 'limit'; left: number } | { ok: false; reason: 'balance'; short: number };

/** Can this total be paid for this day? The parent's daily limit is checked before the balance. */
export function checkOrder(s: FoodState, day: Day, total: number): OrderCheck {
  const left = round2(s.wallet.dailyLimit - spentOn(s, day));
  if (total > left + 0.001) return { ok: false, reason: 'limit', left: Math.max(0, left) };
  if (total > s.wallet.balance + 0.001) return { ok: false, reason: 'balance', short: round2(total - s.wallet.balance) };
  return { ok: true };
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const weekday = (day: Day, lang: 'en' | 'ar') => new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { weekday: 'long' }).format(parseDay(day));

/** Pay for a meal from the wallet and get a pick-up code. Returns nothing when it cannot be paid. */
export function placeOrder(day: Day, items: ID[], slot: PickupSlot): Order | undefined {
  let placed: Order | undefined;
  store.update((d) => {
    const dishes = dishesOf(d, items).filter((dish) => !blockOf(d, dish));
    if (!dishes.length || !orderingOpen(day) || preorderFor(d, day)) return;
    const total = round2(dishes.reduce((n, dish) => n + dish.price, 0));
    if (!checkOrder(d, day, total).ok) return;
    const window = slotWindow(day, slot);
    const order: Order = {
      id: uid('o'),
      day,
      items: dishes.map((dish) => dish.id),
      total,
      source: 'preorder',
      placedAt: nowIso(),
      status: 'placed',
      slot,
      pickupFrom: window.from.toISOString(),
      pickupTo: window.to.toISOString(),
      code: newCode(),
    };
    d.orders.push(order);
    d.wallet.balance = round2(d.wallet.balance - total);
    d.transactions.unshift({ id: uid('tx'), kind: 'purchase', amount: total, at: order.placedAt, orderId: order.id });
    placed = order;
  });
  if (placed) {
    const names = dishesOf(store.get(), placed.items);
    tellParent(
      'food',
      {
        en: `Pre-ordered for ${weekday(day, 'en')}: ${names.map((n) => n.short.en).join(', ')} · ${formatMoney(placed.total, 'en')}`,
        ar: `طلب مسبق ليوم ${weekday(day, 'ar')}: ${names.map((n) => n.short.ar).join('، ')} · ${formatMoney(placed.total, 'ar')}`,
      },
      '/lifestyle/food',
    );
  }
  return placed;
}

/** Before the cut-off a pre-order can be cancelled; the money goes back to the wallet. */
export function cancelOrder(id: ID): boolean {
  let done = false;
  store.update((d) => {
    const order = d.orders.find((o) => o.id === id);
    if (!order || order.status !== 'placed' || !orderingOpen(order.day)) return;
    order.status = 'cancelled';
    d.wallet.balance = round2(d.wallet.balance + order.total);
    d.transactions.unshift({ id: uid('tx'), kind: 'refund', amount: order.total, at: nowIso(), orderId: order.id });
    done = true;
  });
  return done;
}

/** One to five stars and an optional word to the cafeteria. */
export function rateOrder(id: ID, rating: number, comment: string) {
  store.update((d) => {
    const order = d.orders.find((o) => o.id === id);
    if (!order) return;
    order.rating = Math.max(1, Math.min(5, Math.round(rating)));
    const text = comment.trim();
    if (text) order.comment = text;
    else delete order.comment;
    order.ratedAt = nowIso();
  });
}

/** The latest meal the learner has had and not rated yet. */
export function mealToRate(s: FoodState, now = Date.now()): Order | undefined {
  return s.orders
    .filter((o) => phaseOf(o, now) === 'collected' && !o.rating && now - parseDay(o.day).getTime() < 4 * DAY)
    .sort((a, b) => (a.day < b.day ? 1 : -1))[0];
}

/* ───────────── Wallet ───────────── */

export const TOP_UPS = [5, 10, 20];

/** Ask the parent to add money. The balance changes only when the answer arrives. */
export function requestTopUp(amount: number) {
  const balance = store.get().wallet.balance;
  askParent({
    area: 'food',
    kind: 'walletTopUp',
    refId: 'wallet',
    title: { en: `Canteen wallet top-up · ${formatMoney(amount, 'en')}`, ar: `شحن محفظة المقصف · ${formatMoney(amount, 'ar')}` },
    detail: { en: `Balance now ${formatMoney(balance, 'en')}`, ar: `الرصيد الحالي ${formatMoney(balance, 'ar')}` },
    amount,
    link: '/lifestyle/food/wallet',
  });
}

onParentDecision('food', (request) => {
  if (request.kind !== 'walletTopUp' || request.status !== 'approved' || !request.amount) return;
  const amount = request.amount;
  let credited = false;
  store.update((d) => {
    if (d.transactions.some((tx) => tx.requestId === request.id)) return;
    d.wallet.balance = round2(d.wallet.balance + amount);
    d.transactions.unshift({ id: uid('tx'), kind: 'topup', amount, at: request.decidedAt ?? nowIso(), requestId: request.id });
    credited = true;
  });
  if (credited) tellParent('food', { en: `Topped up your canteen wallet · ${formatMoney(amount, 'en')}`, ar: `شحن محفظة المقصف · ${formatMoney(amount, 'ar')}` }, '/lifestyle/food/wallet');
});

/* ───────────── Food habits ───────────── */

export interface HabitStats {
  meals: number;
  /** Share of meals, 0–100. */
  balanced: number;
  produce: number;
  sugary: number;
  fried: number;
  spend: number;
}

/** What the purchases in [from, to) say. A cancelled order never counts; a pre-ordered one already does. */
export function habitStats(s: FoodState, from: number, to: number): HabitStats {
  let meals = 0;
  let balanced = 0;
  let produce = 0;
  let sugary = 0;
  let fried = 0;
  let spend = 0;
  for (const order of s.orders) {
    if (order.status === 'cancelled') continue;
    const day = parseDay(order.day).getTime();
    if (day < from || day >= to) continue;
    const dishes = dishesOf(s, order.items);
    const hasFried = dishes.some((d) => d.fried);
    meals += 1;
    spend += order.total;
    if (hasFried) fried += 1;
    if (!hasFried && dishes.some((d) => d.balanced)) balanced += 1;
    if (dishes.some((d) => d.produce)) produce += 1;
    if (dishes.some((d) => d.sugary)) sugary += 1;
  }
  const share = (n: number) => (meals ? Math.round((n / meals) * 100) : 0);
  return { meals, balanced: share(balanced), produce: share(produce), sugary: share(sugary), fried: share(fried), spend: round2(spend) };
}

/** "This week" = the last seven days plus everything already pre-ordered; "last week" = the seven days before. */
export function habitWeeks(s: FoodState, now = new Date()): { current: HabitStats; previous: HabitStats } {
  const today = startOfDay(now).getTime();
  return { current: habitStats(s, today - 6 * DAY, today + 60 * DAY), previous: habitStats(s, today - 13 * DAY, today - 6 * DAY) };
}

export function favourites(s: FoodState, n = 3): { dish: Dish; times: number }[] {
  const count = new Map<ID, number>();
  for (const order of s.orders) if (order.status !== 'cancelled') for (const id of order.items) count.set(id, (count.get(id) ?? 0) + 1);
  return [...count.entries()]
    .map(([id, times]) => ({ dish: dishOf(s, id), times }))
    .filter((x): x is { dish: Dish; times: number } => !!x.dish && x.dish.kind !== 'drink' && x.times > 1)
    .sort((a, b) => b.times - a.times || (a.dish.id < b.dish.id ? -1 : 1))
    .slice(0, n);
}

/** Up to three tips: first the ones that speak to this week's weak spots, then the general ones. */
export function tipsFor(s: FoodState, stats: HabitStats): Tip[] {
  const wanted = new Set<Tip['about']>();
  if (stats.meals) {
    if (stats.sugary >= 40) wanted.add('sugary');
    if (stats.produce < 60) wanted.add('produce');
    if (stats.fried >= 40) wanted.add('fried');
  }
  const first = s.tips.filter((tip) => wanted.has(tip.about));
  const rest = s.tips.filter((tip) => tip.about === 'always');
  return [...first, ...rest].slice(0, 3);
}

/** Spend per school day for the five most recent school days, oldest first. */
export function spendByDay(s: FoodState, now = new Date()): { date: Date; spend: number }[] {
  const out: { date: Date; spend: number }[] = [];
  for (let d = startOfDay(now); out.length < 5; d = addDays(d, -1)) if (isSchoolDay(d)) out.unshift({ date: d, spend: spentOn(s, dayKey(d)) });
  return out;
}
