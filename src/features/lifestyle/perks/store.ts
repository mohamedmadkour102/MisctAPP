import type { ID } from '@/data/types';
import { uid } from '@/lib/ids';
import { createLifeStore } from '../kit';
import { seedPerks } from './seed';
import type { Offer, OfferUse, PerkCategory, PerksState } from './types';

/**
 * The student card and the pilot's partner offers: which offers the learner has looked at, saved
 * and used. Nothing here needs the parent — a discount is the student's own to use.
 */
const store = createLifeStore<PerksState>('perks', 1, seedPerks);
export const usePerks = store.use;

export const offerPath = (id: ID) => `/lifestyle/perks/${id}`;

/** A one-time code is good for ten minutes. */
export const CODE_MINUTES = 10;

/* ───────────── Reading ───────────── */

/** Uses of an offer in the current calendar month, the one still running included. */
export function usesThisMonth(uses: OfferUse[], offerId: ID, now = new Date()): number {
  return uses.filter((u) => {
    if (u.offerId !== offerId) return false;
    const d = new Date(u.at);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
}

/** The code for this offer that has not run out yet, if there is one. */
export function activeUse(uses: OfferUse[], offerId: ID, now = Date.now()): OfferUse | undefined {
  return uses.find((u) => u.offerId === offerId && u.expiresMs > now);
}

export const isNew = (seen: ID[], offer: Offer) => !seen.includes(offer.id);

/* ───────────── Actions ───────────── */

export function markSeen(offerId: ID) {
  if (store.get().seen.includes(offerId)) return;
  store.update((d) => {
    d.seen.push(offerId);
  });
}

/** Returns whether the offer is saved now. */
export function toggleSaved(offerId: ID): boolean {
  const saved = !store.get().saved.includes(offerId);
  store.update((d) => {
    d.saved = saved ? [offerId, ...d.saved] : d.saved.filter((x) => x !== offerId);
  });
  return saved;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => `MNR-${Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')}`;

/**
 * Make the one-time code for an offer. It counts against the monthly limit the moment it is made;
 * a code that is still running is returned instead of making a second one.
 */
export function redeemOffer(offerId: ID): OfferUse | undefined {
  const st = store.get();
  const offer = st.offers.find((o) => o.id === offerId);
  if (!offer) return undefined;
  const running = activeUse(st.uses, offerId);
  if (running) return running;
  if (usesThisMonth(st.uses, offerId) >= offer.monthlyLimit) return undefined;
  const now = Date.now();
  const use: OfferUse = { id: uid('use'), offerId, code: newCode(), at: new Date(now).toISOString(), expiresMs: now + CODE_MINUTES * 60_000 };
  store.update((d) => {
    d.uses.unshift(use);
    if (d.uses.length > 60) d.uses.length = 60;
  });
  return use;
}

export function suggestPartner(input: { name: string; category: PerkCategory; note: string }) {
  store.update((d) => {
    d.suggestions.unshift({ id: uid('sg'), name: input.name.trim(), category: input.category, note: input.note.trim(), at: new Date().toISOString() });
  });
}

export function removeSuggestion(id: ID) {
  store.update((d) => {
    d.suggestions = d.suggestions.filter((s) => s.id !== id);
  });
}
