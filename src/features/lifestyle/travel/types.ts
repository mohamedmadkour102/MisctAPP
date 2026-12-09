import type { FileRef, ID, ISO, LText } from '@/data/types';

export type TripArtKey = 'sea' | 'campus' | 'desert' | 'city' | 'museum';

export interface ItineraryItem {
  /** 'HH:MM' on that day of the trip. */
  t: string;
  text: LText;
}

export interface Trip {
  id: ID;
  title: LText;
  /** Short name for tight places ("Dead Sea field day"). */
  short: LText;
  place: LText;
  summary: LText;
  art: TripArtKey;
  startsAt: ISO;
  endsAt: ISO;
  international?: boolean;
  /** JD per student; 0 = free. */
  cost: number;
  includes: LText[];
  seats: number;
  /** Seats already given out, the learner's included once he is confirmed. */
  taken: number;
  /** Last moment to register. */
  deadline: ISO;
  meetingPoint: LText;
  /** Teachers from the school directory; the first one leads the trip. */
  teacherIds: ID[];
  leaderPhone: string;
  /** One list per day of the trip. */
  itinerary: ItineraryItem[][];
  bring: { id: ID; text: LText }[];

  /* ── the learner's side ── */
  /** none = not on the trip (a request to the parent may be waiting — that lives in the parent link). */
  state: 'none' | 'confirmed' | 'attended';
  /** The parent request that last settled this trip; an older answer is never shown again. */
  requestId?: ID;
  consentAt?: ISO;
  paidAt?: ISO;
  packed: ID[];
  /** Passport copy, for trips abroad. */
  passport: FileRef[];
  rating?: number;
}

export interface TravelState {
  trips: Trip[];
}
