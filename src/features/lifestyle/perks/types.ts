import type { ID, ISO, LText } from '@/data/types';

export type PerkCategory = 'cinema' | 'food' | 'books' | 'sports' | 'tech' | 'transport';
export const CATEGORIES: PerkCategory[] = ['cinema', 'food', 'books', 'sports', 'tech', 'transport'];

export interface Offer {
  id: ID;
  /** Fictional local partner. */
  partner: LText;
  category: PerkCategory;
  /** The offer in one line ("2 tickets for the price of 1"). */
  title: LText;
  /** What the student gets, in a sentence or two. */
  get: LText;
  terms: LText[];
  branches: LText[];
  validUntil: ISO;
  /** How many times a month one student may use it. */
  monthlyLimit: number;
  addedAt: ISO;
}

/** One time the learner used an offer: a one-time code shown at the counter. */
export interface OfferUse {
  id: ID;
  offerId: ID;
  code: string;
  at: ISO;
  /** Epoch ms — a plain number so the code really expires ten minutes after it was made. */
  expiresMs: number;
}

export interface Suggestion {
  id: ID;
  name: string;
  category: PerkCategory;
  note: string;
  at: ISO;
}

export interface PerksState {
  offers: Offer[];
  /** Offers the learner has opened at least once; the rest count as new. */
  seen: ID[];
  saved: ID[];
  uses: OfferUse[];
  suggestions: Suggestion[];
}
