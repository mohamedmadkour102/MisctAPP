import type { Day } from '@/data/types';
import { addDays, dayKey, daysBetween, parseDay, startOfDay } from '@/lib/time';
import type { Dir, Override, Place, Stop, TransportState } from './types';

/* ───────────── School calendar ───────────── */

/** The school week is Sunday to Thursday. */
export const isSchoolDay = (d: Date) => d.getDay() <= 4;

/** The first school day strictly after `d`. */
export function nextSchoolDay(d: Date): Date {
  let x = addDays(startOfDay(d), 1);
  while (!isSchoolDay(x)) x = addDays(x, 1);
  return x;
}

/** The `n` school days before `d`, most recent first. */
export function schoolDaysBefore(d: Date, n: number): Date[] {
  const out: Date[] = [];
  let x = addDays(startOfDay(d), -1);
  while (out.length < n) {
    if (isSchoolDay(x)) out.push(x);
    x = addDays(x, -1);
  }
  return out;
}

/* ───────────── Time of day ───────────── */

/** 'HH:MM' → minutes after midnight. */
export const hm = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
};
/** Minutes after midnight, with seconds as a fraction. */
export const minuteOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
/** A minute of a given day as a Date (for the formatter). */
export const atMinute = (day: Date, minute: number) => new Date(startOfDay(day).getTime() + Math.round(minute * 60) * 1000);

/* ───────────── Journeys ───────────── */

export type JourneyStatus = 'upcoming' | 'live' | 'done' | 'notRiding' | 'absent';

export interface RunStop {
  stop: Stop;
  /** Position of the stop in `TransportState.stops` (the map uses it). */
  index: number;
  /** Timetable, minutes after midnight. */
  planned: number;
  /** What happened, or what is expected to happen. */
  time: number;
}

export interface Journey {
  /** `${day}-${dir}` — also the route parameter of the tracking screen. */
  id: string;
  day: Day;
  date: Date;
  dir: Dir;
  /** 0 = today, positive = school days ago, negative = still to come. */
  ago: number;
  /** The whole run of the bus, in travel order. */
  run: RunStop[];
  /** Index in `run` of the learner's stop: where he boards (am) or gets off (pm). */
  mine: number;
  /** The learner's part of the run, minutes after midnight. */
  start: number;
  end: number;
  status: JourneyStatus;
  /** True when the times are a record of the day rather than the timetable. */
  recorded: boolean;
  override?: Override;
  /** An approved drop-off other than the home stop. */
  place?: Place;
}

export const journeyId = (day: Day, dir: Dir) => `${day}-${dir}`;

export function parseJourneyId(id: string | undefined): { day: Day; dir: Dir } | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})-(am|pm)$/.exec(id ?? '');
  return m ? { day: m[1], dir: m[2] as Dir } : undefined;
}

/** How many school days ago `date` was (0 today, negative in the future). */
function schoolDaysAgo(date: Date, today: Date): number {
  const diff = daysBetween(date, today);
  if (diff === 0) return 0;
  if (diff < 0) return -1;
  let n = 1;
  for (let x = addDays(date, 1); daysBetween(x, today) > 0; x = addDays(x, 1)) if (isSchoolDay(x)) n += 1;
  return n;
}

const findOverride = (st: TransportState, day: Day, dir: Dir) => st.overrides.find((o) => o.day === day && o.dir === dir);

/**
 * One run of the bus on one day, with the learner's place in it and its state at `now`.
 * Returns nothing for days without a school bus, before the learner's first day, or older than the log.
 */
export function buildJourney(st: TransportState, date: Date, dir: Dir, now: Date): Journey | undefined {
  const day0 = startOfDay(date);
  const day = dayKey(day0);
  if (!isSchoolDay(day0) || daysBetween(parseDay(st.serviceFrom), day0) < 0) return undefined;
  const ago = schoolDaysAgo(day0, startOfDay(now));
  if (ago > 0 && ago >= st.logs.length) return undefined;

  const override = findOverride(st, day, dir);
  const log = ago >= 0 ? st.logs[ago] : undefined;
  const base = hm(dir === 'am' ? st.amStart : st.pmStart);
  const order = st.stops.map((stop, index) => ({ stop, index }));
  if (dir === 'pm') order.reverse();

  const place = dir === 'pm' && override?.dropoff?.approved ? st.places.find((p) => p.id === override.dropoff?.placeId) : undefined;
  const targetId = place?.stopId ?? st.myStopId;
  const mine = Math.max(0, order.findIndex((o) => o.stop.id === targetId));
  const last = order.length - 1;

  // Deviation from the timetable grows evenly between the points that were actually recorded.
  const ramp = (from: number, to: number, i: number, a: number, b: number) => (b === a ? to : from + ((to - from) * (i - a)) / (b - a));
  const delay = (i: number): number => {
    if (dir === 'am') {
      const rec = log?.am;
      if (!rec) return 0;
      return i <= mine ? ramp(0, rec.board, i, 0, mine) : ramp(rec.board, rec.arrive, i, mine, last);
    }
    const rec = log?.pm;
    if (!rec) return 0;
    return i <= mine ? ramp(rec.depart, rec.drop, i, 0, mine) : rec.drop;
  };

  const run: RunStop[] = order.map(({ stop, index }, i) => {
    const planned = base + (dir === 'am' ? stop.am : stop.pm);
    return { stop, index, planned, time: planned + Math.round(delay(i)) };
  });
  const start = run[0].time;
  const end = dir === 'am' ? run[last].time : run[mine].time;

  const recordMissing = ago >= 0 && log != null && (dir === 'am' ? log.am : log.pm) === null;
  let status: JourneyStatus;
  if (override?.notRiding) status = 'notRiding';
  else if (ago < 0) status = 'upcoming';
  else if (recordMissing) status = 'absent';
  else if (ago > 0) status = 'done';
  else {
    const m = minuteOfDay(now);
    status = m < start ? 'upcoming' : m < end ? 'live' : 'done';
  }

  return { id: journeyId(day, dir), day, date: day0, dir, ago, run, mine, start, end, status, recorded: ago >= 0 && log != null && !recordMissing, override, place };
}

/** Can the learner still change his mind about this journey? Only until the bus sets off. */
export function isChangeable(j: Journey, now: Date): boolean {
  if (j.ago < 0) return true;
  return j.ago === 0 && minuteOfDay(now) < j.start;
}

/* ───────────── What the learner sees of a journey ───────────── */

export type JourneyEventKey = 'left' | 'boarded' | 'arrived' | 'boardedSchool' | 'leftSchool' | 'dropped';

export interface JourneyEvent {
  key: JourneyEventKey;
  /** Minutes after midnight. */
  at: number;
  /** The parent gets an alert for this one. */
  parent: boolean;
}

export function journeyEvents(j: Journey): JourneyEvent[] {
  const last = j.run.length - 1;
  if (j.dir === 'am') {
    return [
      { key: 'left', at: j.run[0].time, parent: false },
      { key: 'boarded', at: j.run[j.mine].time, parent: true },
      { key: 'arrived', at: j.run[last].time, parent: true },
    ];
  }
  return [
    { key: 'boardedSchool', at: j.run[0].time - 3, parent: true },
    { key: 'leftSchool', at: j.run[0].time, parent: false },
    { key: 'dropped', at: j.run[j.mine].time, parent: true },
  ];
}

/** Where the bus is in the learner's story at minute `m`. */
export interface Progress {
  /** before = the bus has not set off; approaching = on its way to the learner's stop (am only);
   *  aboard = the learner is on the bus; over = he has arrived / got off. */
  phase: 'before' | 'approaching' | 'aboard' | 'over';
  /** Stops still to make before the one that matters next (the learner's stop, or the school). */
  stopsLeft: number;
  /** The stop that matters next, and when the bus gets there. */
  target: RunStop;
  /** Index in `run` of the next stop the bus will reach (run.length when the run is over). */
  nextIndex: number;
}

export function progressAt(j: Journey, m: number): Progress {
  const last = j.run.length - 1;
  let nextIndex = j.run.findIndex((r) => r.time > m);
  if (nextIndex < 0) nextIndex = j.run.length;
  const finalIndex = j.dir === 'am' ? last : j.mine;
  const targetIndex = j.dir === 'am' && m < j.run[j.mine].time ? j.mine : finalIndex;
  const phase: Progress['phase'] = m < j.start ? 'before' : m >= j.run[finalIndex].time ? 'over' : j.dir === 'am' && m < j.run[j.mine].time ? 'approaching' : 'aboard';
  return { phase, stopsLeft: Math.max(0, targetIndex - Math.max(nextIndex, 1) + 1), target: j.run[targetIndex], nextIndex };
}

/** The window a replay covers: a little before the bus sets off until the learner is where he is going. */
export function replayWindow(j: Journey): { from: number; to: number } {
  return { from: j.start - (j.dir === 'pm' ? 4 : 1), to: j.end + 0.5 };
}

/* ───────────── The board: today, what is next, what just happened ───────────── */

export interface Board {
  /** Today's journeys (empty on Friday, Saturday and before the first day). */
  today: Journey[];
  /** The next school day's journeys. */
  next: Journey[];
  /** A journey under way right now that the learner is riding. */
  live?: Journey;
  /** The next journey the learner will ride. */
  upcoming?: Journey;
  /** The most recent journey he completed — what a replay shows. */
  lastDone?: Journey;
}

export function buildBoard(st: TransportState, now: Date): Board {
  const today0 = startOfDay(now);
  const both = (d: Date) => (['am', 'pm'] as Dir[]).map((dir) => buildJourney(st, d, dir, now)).filter((j): j is Journey => !!j);

  const today = both(today0);
  // The first school day after today on which the learner has a bus.
  let nextDay = nextSchoolDay(today0);
  const first = parseDay(st.serviceFrom);
  if (daysBetween(nextDay, first) > 0) nextDay = isSchoolDay(first) ? first : nextSchoolDay(first);
  const next = both(nextDay);

  const live = today.find((j) => j.status === 'live');
  const ahead = [...today, ...next, ...both(nextSchoolDay(nextDay))];
  const upcoming = ahead.find((j) => j.status === 'upcoming');

  const past = [...today].reverse();
  for (const d of schoolDaysBefore(today0, Math.max(0, st.logs.length - 1))) past.push(...both(d).reverse());
  const lastDone = past.find((j) => j.status === 'done');

  return { today, next, live, upcoming, lastDone };
}

/* ───────────── History ───────────── */

export interface Punctuality {
  days: number;
  /** Mornings the bus reached the stop within two minutes of the timetable. */
  onTime: number;
  /** Average minutes late at the stop (negative = early). */
  average: number;
}

export function punctuality(mornings: Journey[]): Punctuality {
  const done = mornings.filter((j) => j.status === 'done');
  const diffs = done.map((j) => j.run[j.mine].time - j.run[j.mine].planned);
  const sum = diffs.reduce((a, b) => a + b, 0);
  return { days: done.length, onTime: diffs.filter((d) => Math.abs(d) <= 2).length, average: done.length ? Math.round(sum / done.length) : 0 };
}
