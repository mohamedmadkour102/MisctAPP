import type { ID, ISO, LText, Txt } from '@/data/types';

/** What a teacher can recommend. `screening` is a film shown at the school film club. */
export type RecType = 'book' | 'story' | 'film' | 'screening' | 'play';
export const REC_TYPES: RecType[] = ['book', 'story', 'film', 'screening', 'play'];

export type ListStatus = 'want' | 'now' | 'done';
export type CoverTone = 'navy' | 'cyan' | 'orange' | 'slate' | 'green' | 'amber';

export interface Recommendation {
  id: ID;
  type: RecType;
  title: LText;
  /** Author or director. */
  creator: LText;
  year: number;
  /** Pages for things you read, minutes for things you watch. */
  length: number;
  /** One plain sentence saying what it is. */
  about: LText;
  teacherId: ID;
  /** The teacher's own words on why it is worth the time. */
  note: LText;
  courseId?: ID;
  recommendedAt: ISO;
  /** Where to find it, in words. */
  where: LText;
  /** Present when the school library holds copies that can be reserved. */
  library?: { copies: number; available: number; shelf: string };
  /** The film-club screening of this film. */
  eventId?: ID;
  tone: CoverTone;
}

/** The learner's own record of one recommendation. */
export interface Entry {
  status: ListStatus;
  /** Pages read or minutes watched. */
  progress: number;
  addedAt: ISO;
  finishedAt?: ISO;
  rating?: number;
  reflection?: Txt;
  /** When the reflection went to the recommending teacher. */
  sentAt?: ISO;
  /** The teacher's answer to the reflection. */
  reply?: LText;
}

export interface Reservation {
  at: ISO;
  pickupBy: ISO;
  code: string;
}

export type EventKind = 'filmClub' | 'bookFair' | 'theatre' | 'festival';

export interface CultureEvent {
  id: ID;
  kind: EventKind;
  title: LText;
  about: LText;
  at: ISO;
  minutes: number;
  venue: LText;
  /** Total seats; absent for open events. */
  seats?: number;
  /** Seats already taken (includes the learner's when `going`). */
  taken: number;
  going: boolean;
  recId?: ID;
  /** Off-campus or paid: the parent has to agree first. */
  needsParent?: boolean;
  fee?: number;
}

export interface CultureState {
  recs: Recommendation[];
  /** This week's recommendation. */
  pickId: ID;
  entries: Record<ID, Entry>;
  /** Recommendations the learner has opened. */
  seen: ID[];
  reservations: Record<ID, Reservation>;
  events: CultureEvent[];
  /** Books to finish this school year; null until the learner sets it. */
  goal: number | null;
}
