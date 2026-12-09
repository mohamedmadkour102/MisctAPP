import type { Day, ID, ISO, LText, Tone } from '@/data/types';

export type SportKey = 'pe' | 'football' | 'basketball' | 'swimming' | 'athletics' | 'tennis' | 'karate' | 'fitness';

/** PE teachers and coaches — sport staff are not part of the academic teacher list. */
export interface Coach {
  id: ID;
  name: LText;
  role: LText;
  tone: Tone;
}

/** One weekly slot of a programme. `at` is its next occurrence. */
export interface Slot {
  at: ISO;
  durationMin: number;
}

export type Membership = 'none' | 'tryout' | 'member';

export interface Program {
  id: ID;
  /** school = free, run by the PE department; extra = paid after-school academy or club. */
  group: 'school' | 'extra';
  sport: SportKey;
  name: LText;
  /** Short name used in session titles and tiles ("Football training"). */
  short: LText;
  summary: LText;
  about: LText;
  /** What a typical week contains. */
  includes: LText[];
  bring: LText[];
  coachId: ID;
  place: LText;
  slots: Slot[];
  /** Times the coach offers for a try-out (school teams). */
  tryouts?: ISO[];
  /** Who runs it (extracurricular programmes). */
  provider?: LText;
  /** JD per term. */
  fee?: number;
  seatsTotal?: number;
  seatsLeft?: number;
  level?: LText;
  /** Part of the timetable: cannot be joined or left. */
  compulsory?: boolean;
  status: Membership;
  joinedAt?: ISO;
  tryoutAt?: ISO;
}

export type SessionKind = 'pe' | 'training' | 'academy' | 'tryout' | 'match';
export type AbsenceReason = 'unwell' | 'study' | 'family' | 'other';

/** The learner's answer to a session: coming or not. */
export interface Answer {
  going: boolean;
  reason?: AbsenceReason;
  at: ISO;
}

export interface Session {
  id: ID;
  programId: ID;
  kind: Exclude<SessionKind, 'match'>;
  title: LText;
  short: LText;
  at: ISO;
  durationMin: number;
  place: LText;
  coachId: ID;
  bring: LText[];
  /** What the coach planned for it. */
  focus?: LText;
  answer?: Answer;
}

export interface MatchLine {
  minutes: number;
  goals: number;
  assists: number;
}

/** A school-team match: upcoming, or played with a result. */
export interface Fixture {
  id: ID;
  programId: ID;
  opponent: LText;
  competition: LText;
  home: boolean;
  at: ISO;
  place: LText;
  /** Minutes before kick-off the squad meets. */
  meetBeforeMin: number;
  bring: LText[];
  note?: LText;
  result?: { us: number; them: number };
  scorers?: LText;
  coachComment?: LText;
  /** The learner's own numbers in a played match. */
  mine?: MatchLine;
  answer?: Answer;
}

export type DoseUnit = 'reps' | 'sec' | 'min' | 'm';

export interface Exercise {
  id: ID;
  name: LText;
  /** Sets × amount (unit), or just an amount when sets is 1. */
  sets: number;
  amount: number;
  unit: DoseUnit;
  /** The coach's cue for doing it well. */
  cue?: LText;
  done: boolean;
}

export type Feel = 'easy' | 'right' | 'hard';

export interface PlanDay {
  day: Day;
  kind: 'work' | 'rest' | 'match';
  title: LText;
  durationMin: number;
  note?: LText;
  exercises: Exercise[];
  /** How the day felt, sent to the coach once the day is complete. */
  feel?: Feel;
}

/** The programme a coach assigns: one week at a time. */
export interface Plan {
  id: ID;
  programId: ID;
  coachId: ID;
  title: LText;
  week: number;
  weeks: number;
  focus: LText;
  note: LText;
  noteAt: ISO;
  days: PlanDay[];
  /** Completion (0–100) of the weeks already finished, oldest first. */
  history: number[];
  /** The parent was told this week is complete. */
  reported?: boolean;
}

export type FitnessMetric = 'sprint' | 'beep' | 'pushups' | 'reach';

export interface FitnessTest {
  id: ID;
  label: LText;
  at: ISO;
  /** Raw results: seconds, level, count, centimetres. */
  values: Record<FitnessMetric, number>;
  /** Each result scored 0–100 against the standard for the learner's age. */
  scores: Record<FitnessMetric, number>;
}

export interface Team {
  programId: ID;
  name: LText;
  position: LText;
  shirt: number;
  league: LText;
  rank: number;
  teams: number;
}

export interface SportsState {
  coaches: Record<ID, Coach>;
  programs: Program[];
  sessions: Session[];
  fixtures: Fixture[];
  team: Team;
  plan: Plan | null;
  fitness: FitnessTest[];
  nextFitnessTest: ISO;
}
