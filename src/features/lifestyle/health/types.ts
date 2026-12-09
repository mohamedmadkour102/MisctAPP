import type { Day, FileRef, ID, ISO, LText, Txt } from '@/data/types';

export interface Allergy {
  id: ID;
  name: LText;
  severity: LText;
  reaction: LText;
  /** What the school does about it. */
  plan: LText;
}

export interface Condition {
  id: ID;
  name: LText;
  note: LText;
  /** What staff do when it flares up. */
  plan: LText;
}

export interface Medication {
  id: ID;
  name: LText;
  dose: LText;
  when: LText;
  kept: LText;
}

export interface Contact {
  id: ID;
  /** The linked parent: name, relation and phone come from the learner's profile. */
  guardian?: boolean;
  name?: LText;
  relation?: LText;
  phone?: string;
}

/** A line in the record's history: who changed what, and when. */
export interface RecordEvent {
  id: ID;
  text: LText;
  by: 'parent' | 'school';
  at: ISO;
}

export type RecordField = 'allergies' | 'conditions' | 'medication' | 'contacts' | 'doctor' | 'other';

/** A correction the learner asked the parent to make. Its state lives in the parent request. */
export interface ChangeRequest {
  id: ID;
  field: RecordField;
  text: string;
  at: ISO;
  applied?: boolean;
  appliedAt?: ISO;
}

export interface MedicalRecord {
  bloodType: string;
  allergies: Allergy[];
  conditions: Condition[];
  medication: Medication[];
  contacts: Contact[];
  contactsUpdatedAt: ISO;
  doctor: { name: LText; clinic: LText; phone: string };
  history: RecordEvent[];
}

export interface Measurement {
  id: ID;
  label: LText;
  at: ISO;
  heightCm: number;
  weightKg: number;
}

export type ScreeningKind = 'vision' | 'dental' | 'hearing';

export interface Screening {
  id: ID;
  kind: ScreeningKind;
  lastAt?: ISO;
  result?: LText;
  note?: LText;
  nextDue: ISO;
}

export interface Vaccine {
  id: ID;
  name: LText;
  protects: LText;
  dose: LText;
  /** done = on record · due = needs the parent's consent · booked = consent given, scheduled. */
  status: 'done' | 'due' | 'booked';
  doneAt?: ISO;
  dueAt?: ISO;
  place: LText;
}

export interface Visit {
  id: ID;
  at: ISO;
  reason: LText;
  done: LText;
  outcome: 'class' | 'home';
  durationMin: number;
  parentNotified: boolean;
  /** How the parent was told. */
  parentHow: 'app' | 'call';
  temperature?: number;
}

export type Symptom = 'headache' | 'stomach' | 'dizzy' | 'injury' | 'breathing' | 'other';

export interface Appointment {
  id: ID;
  at: ISO;
  /** me = booked by the learner ("I don't feel well") · school = set by the nurse. */
  by: 'me' | 'school';
  title?: LText;
  symptom?: Symptom;
  note?: string;
}

export type DocumentKind = 'doctorNote' | 'sickLeave' | 'prescription' | 'report';

export interface MedicalDocument {
  id: ID;
  kind: DocumentKind;
  title: Txt;
  at: ISO;
  from: 'me' | 'parent' | 'doctor' | 'school';
  file: FileRef;
  /** sent = waiting for the nurse · reviewed = seen and filed. */
  status: 'sent' | 'reviewed';
  note?: Txt;
}

export interface HabitLog {
  day: Day;
  water: number;
  sleep: number;
  active: number;
  breakfast: boolean;
}

export type HabitKey = 'water' | 'sleep' | 'active' | 'breakfast';

export interface HabitProgramme {
  title: LText;
  note: LText;
  noteAt: ISO;
  startedAt: ISO;
  targets: { water: number; sleep: number; active: number };
  log: HabitLog[];
}

export interface HealthState {
  /** `open` / `close` are clock times (HH:mm) on school days. */
  nurse: { name: LText; role: LText; room: LText; days: LText; open: string; close: string };
  record: MedicalRecord;
  changes: ChangeRequest[];
  measurements: Measurement[];
  screenings: Screening[];
  vaccines: Vaccine[];
  visits: Visit[];
  appointments: Appointment[];
  documents: MedicalDocument[];
  habits: HabitProgramme;
}
