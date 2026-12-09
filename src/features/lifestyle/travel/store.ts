import type { FileRef, ID, LText, Lang } from '@/data/types';
import { translate } from '@/i18n';
import { useSettings } from '@/state/settings';
import { createLifeStore, formatMoney } from '../kit';
import { askParent, onParentDecision, tellParent, type ParentRequest } from '../parent';
import { seedTravel } from './seed';
import type { TravelState, Trip } from './types';

/**
 * School trips and the learner's place on them. Joining a trip is never his decision alone: the
 * consent form and the fee go to the parent portal, and the answer comes back through the parent link.
 */
const store = createLifeStore<TravelState>('travel', 1, seedTravel);
export const useTravel = store.use;

export const tripPath = (id: ID) => `/lifestyle/travel/${id}`;
const both = (make: (lang: Lang) => string): LText => ({ en: make('en'), ar: make('ar') });
/**
 * A request's title and detail go out as plain text in the learner's current language: the parent
 * link copies a request out of its store when it is answered, and only plain strings survive that.
 */
const current = (make: (lang: Lang) => string): string => make(useSettings.getState().lang);
const find = (d: TravelState, id: ID) => d.trips.find((t) => t.id === id);

/* ───────────── Where a trip stands for the learner ───────────── */

export type TripStatus = 'confirmed' | 'attended' | 'pending' | 'declined' | 'open' | 'full' | 'closed';

/** The parent request that still says something about this trip (not one already settled or withdrawn). */
export function activeRequest(trip: Trip, request: ParentRequest | undefined): ParentRequest | undefined {
  if (!request || request.id === trip.requestId || request.status === 'cancelled') return undefined;
  return request;
}

export function tripStatus(trip: Trip, request: ParentRequest | undefined, now = new Date()): TripStatus {
  if (trip.state !== 'none') return trip.state;
  const active = activeRequest(trip, request);
  if (active?.status === 'pending') return 'pending';
  if (trip.taken >= trip.seats) return 'full';
  if (new Date(trip.deadline).getTime() < now.getTime()) return 'closed';
  return active?.status === 'declined' ? 'declined' : 'open';
}

/** What a confirmed traveller still has to do. */
export function missingFor(trip: Trip): { passport: boolean; toPack: number } {
  return { passport: !!trip.international && trip.passport.length === 0, toPack: trip.bring.length - trip.packed.length };
}

/* ───────────── Actions ───────────── */

/** "Request to join": the consent form and the fee go to the parent. */
export function requestToJoin(tripId: ID) {
  const trip = find(store.get(), tripId);
  if (!trip || trip.state !== 'none') return;
  askParent({
    area: 'travel',
    kind: 'tripConsent',
    refId: trip.id,
    title: current((lang) => translate(lang, trip.cost > 0 ? 'travel.parentAsk.paid' : 'travel.parentAsk.free', { trip: trip.title[lang], amount: formatMoney(trip.cost, lang) })),
    detail: current((lang) => translate(lang, 'travel.parentAsk.detail', { place: trip.place[lang] })),
    amount: trip.cost > 0 ? trip.cost : undefined,
    link: tripPath(trip.id),
  });
}

onParentDecision('travel', (request) => {
  if (request.kind !== 'tripConsent' || !request.refId) return;
  store.update((d) => {
    const trip = find(d, request.refId as ID);
    if (!trip || trip.state !== 'none') return;
    if (request.status !== 'approved') return;
    trip.state = 'confirmed';
    trip.requestId = request.id;
    trip.consentAt = request.decidedAt;
    trip.paidAt = request.decidedAt;
    trip.taken = Math.min(trip.seats, trip.taken + 1);
    trip.packed = [];
    trip.passport = [];
  });
});

/** Give the seat back. The fee, if there was one, is refunded to the parent. */
export function withdrawFromTrip(tripId: ID) {
  const trip = find(store.get(), tripId);
  if (!trip || trip.state !== 'confirmed') return;
  store.update((d) => {
    const t = find(d, tripId);
    if (!t) return;
    t.state = 'none';
    t.taken = Math.max(0, t.taken - 1);
    t.packed = [];
    t.passport = [];
    delete t.consentAt;
    delete t.paidAt;
  });
  tellParent(
    'travel',
    both((lang) => translate(lang, trip.cost > 0 ? 'travel.parentEvent.withdrewPaid' : 'travel.parentEvent.withdrewFree', { trip: trip.title[lang], amount: formatMoney(trip.cost, lang) })),
    tripPath(tripId),
  );
}

export function togglePacked(tripId: ID, itemId: ID) {
  store.update((d) => {
    const t = find(d, tripId);
    if (!t) return;
    t.packed = t.packed.includes(itemId) ? t.packed.filter((x) => x !== itemId) : [...t.packed, itemId];
  });
}

export function setPassport(tripId: ID, files: FileRef[]) {
  const had = find(store.get(), tripId)?.passport.length ?? 0;
  store.update((d) => {
    const t = find(d, tripId);
    if (t) t.passport = files.slice(0, 1);
  });
  const trip = find(store.get(), tripId);
  if (trip && !had && files.length) tellParent('travel', both((lang) => translate(lang, 'travel.parentEvent.passport', { trip: trip.title[lang] })), tripPath(tripId));
}

export function rateTrip(tripId: ID, rating: number) {
  store.update((d) => {
    const t = find(d, tripId);
    if (t && t.state === 'attended') t.rating = Math.max(1, Math.min(5, Math.round(rating)));
  });
}
