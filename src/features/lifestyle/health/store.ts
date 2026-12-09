import type { FileRef, ID, ISO, LText } from '@/data/types';
import { uid } from '@/lib/ids';
import { addDays, dayKey, startOfDay } from '@/lib/time';
import { createLifeStore } from '../kit';
import { askParent, onParentDecision, tellParent, useParentLink, type ParentRequest } from '../parent';
import { seedHealth } from './seed';
import type { Appointment, DocumentKind, HabitKey, HabitLog, HabitProgramme, HealthState, Measurement, RecordField, ScreeningKind, Symptom } from './types';

const store = createLifeStore<HealthState>('health', 2, seedHealth);

export const useHealth = store.use;
export const getHealth = store.get;

const ROOT = '/lifestyle/health';
const nowIso = () => new Date().toISOString();
const L = (en: string, ar: string): LText => ({ en, ar });

/* ───────────── Labels that also travel to the parent portal ───────────── */

export const CLINIC_VISIT = L('School clinic visit', 'زيارة عيادة المدرسة');
export const CLINIC_PLACE = L('School clinic', 'عيادة المدرسة');

export const SCREENING_NAME: Record<ScreeningKind, LText> = {
  vision: L('Vision screening', 'فحص النظر'),
  dental: L('Dental check', 'فحص الأسنان'),
  hearing: L('Hearing screening', 'فحص السمع'),
};

const SYMPTOM: Record<Symptom, LText> = {
  headache: L('headache', 'صداع'),
  stomach: L('stomach ache', 'ألم في المعدة'),
  dizzy: L('feeling dizzy', 'دوخة'),
  injury: L('a sports injury', 'إصابة رياضية'),
  breathing: L('wheezy or short of breath', 'صفير أو ضيق في التنفّس'),
  other: L('not feeling well', 'توعّك'),
};

const FIELD: Record<RecordField, LText> = {
  allergies: L('allergies', 'الحساسية'),
  conditions: L('health conditions', 'الحالات الصحية'),
  medication: L('medication', 'الأدوية'),
  contacts: L('emergency contacts', 'جهات الاتصال في حالات الطوارئ'),
  doctor: L('family doctor', 'طبيب العائلة'),
  other: L('other details', 'تفاصيل أخرى'),
};

/* ───────────── Reading ───────────── */

export const bmi = (m: Measurement) => m.weightKg / (m.heightCm / 100) ** 2;

const APPOINTMENT_MIN = 20;

export interface DueItem {
  key: string;
  kind: 'appointment' | 'vaccine' | 'screening';
  id: ID;
  at: ISO;
  title: LText;
  place: LText;
  /** A vaccine that still needs the parent's consent. */
  needsConsent?: boolean;
  /** Booked by the learner, so the learner may cancel it. */
  mine?: boolean;
}

/** What is coming up in the record, soonest first: clinic appointments, vaccines, screenings. */
export function dueItems(state: HealthState, now = Date.now()): DueItem[] {
  const items: DueItem[] = [];
  for (const a of state.appointments) {
    if (new Date(a.at).getTime() + APPOINTMENT_MIN * 60_000 <= now) continue;
    items.push({ key: `a:${a.id}`, kind: 'appointment', id: a.id, at: a.at, title: a.title ?? CLINIC_VISIT, place: CLINIC_PLACE, mine: a.by === 'me' });
  }
  for (const v of state.vaccines) {
    if (v.status === 'done' || !v.dueAt) continue;
    items.push({ key: `v:${v.id}`, kind: 'vaccine', id: v.id, at: v.dueAt, title: v.name, place: v.place, needsConsent: v.status === 'due' });
  }
  for (const s of state.screenings) {
    const due = new Date(s.nextDue).getTime();
    if (due < now - 24 * 60 * 60_000 || due > now + 45 * 24 * 60 * 60_000) continue;
    items.push({ key: `s:${s.id}`, kind: 'screening', id: s.id, at: s.nextDue, title: SCREENING_NAME[s.kind], place: CLINIC_PLACE });
  }
  return items.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

/**
 * Free slots with the school nurse: the rest of today while the clinic is open, otherwise the
 * first slots of the next morning.
 */
export function clinicSlots(taken: ISO[], now = new Date()): ISO[] {
  const open = 7 * 60 + 45;
  const close = 14 * 60 + 30;
  const minutes = now.getHours() * 60 + now.getMinutes();
  let day = startOfDay(now);
  let first = Math.ceil((minutes + 10) / 15) * 15;
  if (first > close) {
    day = addDays(day, 1);
    first = open;
  } else if (first < open) first = open;
  const slots: ISO[] = [];
  for (const offset of [0, 15, 30, 60, 90, 120]) {
    const m = first + offset;
    if (m > close + 15) break;
    const d = new Date(day);
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
    const iso = d.toISOString();
    if (!taken.includes(iso)) slots.push(iso);
  }
  return slots.slice(0, 5);
}

export const emptyLog = (day: string): HabitLog => ({ day, water: 0, sleep: 0, active: 0, breakfast: false });

export function habitMet(log: HabitLog | undefined, targets: HabitProgramme['targets']): Record<HabitKey, boolean> {
  return {
    water: !!log && log.water >= targets.water,
    sleep: !!log && log.sleep >= targets.sleep,
    active: !!log && log.active >= targets.active,
    breakfast: !!log && log.breakfast,
  };
}

export function goalsMet(log: HabitLog | undefined, targets: HabitProgramme['targets']): number {
  const met = habitMet(log, targets);
  return (met.water ? 1 : 0) + (met.sleep ? 1 : 0) + (met.active ? 1 : 0) + (met.breakfast ? 1 : 0);
}

/** A day counts towards the streak when at least three of the four habits were met. */
export const STREAK_GOALS = 3;

export function habitStreak(habits: HabitProgramme, now = new Date()): number {
  const byDay = new Map(habits.log.map((l) => [l.day, l]));
  let streak = goalsMet(byDay.get(dayKey(now)), habits.targets) >= STREAK_GOALS ? 1 : 0;
  for (let back = 1; back < 400; back++) {
    if (goalsMet(byDay.get(dayKey(addDays(now, -back))), habits.targets) < STREAK_GOALS) break;
    streak += 1;
  }
  return streak;
}

/* ───────────── Clinic ───────────── */

/** "I don't feel well": a slot with the school nurse. The parent is told at once. */
export function bookClinic(at: ISO, symptom: Symptom, note: string): ID {
  const id = uid('ap');
  const appointment: Appointment = { id, at, by: 'me', symptom, note: note.trim() || undefined };
  store.update((d) => {
    d.appointments.push(appointment);
  });
  tellParent('health', L(`Was told you booked a school-clinic visit: ${SYMPTOM[symptom].en}`, `وصله إشعار بحجزك زيارة لعيادة المدرسة: ${SYMPTOM[symptom].ar}`), `${ROOT}/visits`);
  return id;
}

export function cancelAppointment(id: ID) {
  const out = { removed: false };
  store.update((d) => {
    const i = d.appointments.findIndex((a) => a.id === id && a.by === 'me');
    if (i < 0) return;
    d.appointments.splice(i, 1);
    out.removed = true;
  });
  if (out.removed) tellParent('health', L('Was told you cancelled your school-clinic visit', 'وصله إشعار بإلغائك زيارة عيادة المدرسة'), `${ROOT}/visits`);
}

/* ───────────── Requests to the parent ───────────── */

/** A vaccine at school needs the parent's consent first. */
export function requestVaccineConsent(vaccineId: ID) {
  const v = store.get().vaccines.find((x) => x.id === vaccineId);
  if (!v || v.status !== 'due') return;
  askParent({
    area: 'health',
    kind: 'vaccineConsent',
    refId: v.id,
    title: L(`Consent for the ${v.name.en.toLowerCase()}`, `الموافقة على ${v.name.ar}`),
    detail: L(`Given by the school nurse at the ${v.place.en.toLowerCase()}`, `تعطيها ممرّضة المدرسة في ${v.place.ar}`),
    link: `${ROOT}/vaccinations`,
  });
}

/** The record belongs to the parent and the school: the learner can only ask for a correction. */
export function requestChange(field: RecordField, text: string) {
  const id = uid('chg');
  store.update((d) => {
    d.changes.unshift({ id, field, text: text.trim(), at: nowIso() });
  });
  askParent({
    area: 'health',
    kind: 'recordChange',
    refId: id,
    title: L(`Correct my medical record: ${FIELD[field].en}`, `تصحيح في سجلّي الطبي: ${FIELD[field].ar}`),
    detail: text.trim(),
    link: ROOT,
  });
}

/**
 * parent.ts hands a handler a shallow copy of the request made inside an immer recipe, so a bilingual
 * `title` / `detail` arrives as a draft proxy that is already revoked — and the notification the
 * foundation builds from it right after the handlers would throw. Re-reading both from the stored
 * (finalised) request keeps the approval banner working; a no-op once the copy is made safely.
 */
function settle(request: ParentRequest) {
  const stored = useParentLink.getState().requests.find((r) => r.id === request.id);
  if (!stored) return;
  request.title = stored.title;
  request.detail = stored.detail;
}

onParentDecision('health', (request) => {
  settle(request);
  if (request.status !== 'approved' || !request.refId) return;
  const at = request.decidedAt ?? nowIso();
  store.update((d) => {
    if (request.kind === 'vaccineConsent') {
      const v = d.vaccines.find((x) => x.id === request.refId);
      if (!v || v.status !== 'due') return;
      v.status = 'booked';
      d.record.history.unshift({ id: uid('h'), text: L(`Consent given: ${v.name.en.toLowerCase()}`, `الموافقة على: ${v.name.ar}`), by: 'parent', at });
    }
    if (request.kind === 'recordChange') {
      const c = d.changes.find((x) => x.id === request.refId);
      if (!c || c.applied) return;
      c.applied = true;
      c.appliedAt = at;
    }
  });
});

/* ───────────── Documents ───────────── */

export const DOCUMENT_KIND: Record<DocumentKind, LText> = {
  doctorNote: L('Doctor’s note', 'تقرير من الطبيب'),
  sickLeave: L('Sick-leave note', 'تقرير إجازة مرضية'),
  prescription: L('Prescription', 'وصفة طبية'),
  report: L('Medical report', 'تقرير طبي'),
};

export function uploadDocument(kind: DocumentKind, file: FileRef, note: string) {
  store.update((d) => {
    d.documents.unshift({ id: uid('doc'), kind, title: DOCUMENT_KIND[kind], at: nowIso(), from: 'me', file, status: 'sent', note: note.trim() || undefined });
  });
  tellParent('health', L('Was told you sent a medical document to the school nurse', 'وصله إشعار بإرسالك وثيقة طبية إلى ممرّضة المدرسة'), `${ROOT}/documents`);
}

/** A document the learner sent can be taken back until the nurse has reviewed it. */
export function removeDocument(id: ID) {
  store.update((d) => {
    d.documents = d.documents.filter((x) => !(x.id === id && x.from === 'me' && x.status === 'sent'));
  });
}

/* ───────────── Habits ───────────── */

function today(d: HealthState): HabitLog {
  const key = dayKey(new Date());
  let log = d.habits.log.find((l) => l.day === key);
  if (!log) {
    d.habits.log.push(emptyLog(key));
    log = d.habits.log[d.habits.log.length - 1];
  }
  return log;
}

/** Tap a glass: fills up to it; tapping the last filled one empties it again. */
export function setWater(glasses: number) {
  store.update((d) => {
    const log = today(d as HealthState);
    log.water = log.water === glasses ? glasses - 1 : glasses;
  });
}

export function setSleep(hours: number) {
  store.update((d) => {
    const log = today(d as HealthState);
    log.sleep = log.sleep === hours ? 0 : hours;
  });
}

export function addActive(minutes: number) {
  store.update((d) => {
    const log = today(d as HealthState);
    log.active = Math.max(0, Math.min(240, log.active + minutes));
  });
}

export function resetActive() {
  store.update((d) => {
    today(d as HealthState).active = 0;
  });
}

export function toggleBreakfast() {
  store.update((d) => {
    const log = today(d as HealthState);
    log.breakfast = !log.breakfast;
  });
}
