import type { Day, ID, LText } from '@/data/types';

/** am = home → school, pm = school → home. */
export type Dir = 'am' | 'pm';

export interface Stop {
  id: ID;
  /** Number painted on the stop sign and shown on the map; the school has none. */
  no: number;
  name: LText;
  /** Minutes after the first pick-up on the morning run. */
  am: number;
  /** Minutes after leaving school on the afternoon run. */
  pm: number;
  school?: boolean;
}

export interface CrewMember {
  name: LText;
  phone: string;
}

/**
 * What happened on one school day, as minutes of deviation from the timetable.
 * Index 0 is today, 1 the school day before it, and so on — no dates, so the log stays right
 * whatever day the demo is opened on. `null` = the learner was not on that bus.
 */
export interface DayLog {
  am: { board: number; arrive: number } | null;
  pm: { depart: number; drop: number } | null;
}

/** Somewhere the parent has pre-approved as a possible drop-off instead of the home stop. */
export interface Place {
  id: ID;
  name: LText;
  address: LText;
  stopId: ID;
}

/** A change the learner made to one journey. */
export interface Override {
  day: Day;
  dir: Dir;
  notRiding?: boolean;
  dropoff?: { placeId: ID; requestId: ID; approved: boolean };
}

export interface TransportState {
  bus: { number: string; plate: string; capacity: number; riders: number; route: LText; driver: CrewMember; supervisor: CrewMember };
  /** 'HH:MM' the first pick-up of the morning run / the bus leaves school. */
  amStart: string;
  pmStart: string;
  /** In morning order; the last one is the school. */
  stops: Stop[];
  myStopId: ID;
  /** Walk from home to the stop, in minutes. */
  walkMin: number;
  /** First day the learner rides this bus. */
  serviceFrom: Day;
  logs: DayLog[];
  overrides: Override[];
  places: Place[];
}
