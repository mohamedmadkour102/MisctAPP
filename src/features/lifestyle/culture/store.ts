import type { ID, LText } from '@/data/types';
import { DAY, relIso } from '@/lib/time';
import { getDb } from '@/state/db';
import { createLifeStore } from '../kit';
import { askParent, onParentDecision, tellParent } from '../parent';
import { schoolDaysAhead, seedCulture } from './seed';
import type { CultureEvent, CultureState, Entry, ListStatus, Recommendation, Reservation } from './types';

/**
 * Culture — what teachers recommend beyond the textbook, the learner's own list, the school library
 * holds and the cultural events at school. Screens only read; every change goes through the
 * functions below.
 */

const store = createLifeStore<CultureState>('culture', 1, seedCulture);
export const useCulture = store.use;

const nowIso = () => new Date().toISOString();

/* ───────────── Reading ───────────── */

/** Films and screenings are measured in minutes, everything else in pages. */
export const isWatch = (rec: Pick<Recommendation, 'type'>) => rec.type === 'film' || rec.type === 'screening';
/** What counts towards the yearly reading goal. */
export const isBook = (rec: Pick<Recommendation, 'type'>) => rec.type === 'book' || rec.type === 'play';

const NEW_FOR_DAYS = 7;
/** A recommendation the learner has not opened yet and that is still recent. */
export const isUnseen = (s: CultureState, rec: Recommendation, now = Date.now()) => !s.seen.includes(rec.id) && !s.entries[rec.id] && now - new Date(rec.recommendedAt).getTime() < NEW_FOR_DAYS * DAY;

export const eventEnded = (e: CultureEvent, now = Date.now()) => new Date(e.at).getTime() + e.minutes * 60_000 < now;
export const seatsLeft = (e: CultureEvent) => (e.seats == null ? undefined : Math.max(0, e.seats - e.taken));
export const booksFinished = (s: CultureState) => s.recs.reduce((n, r) => n + (isBook(r) && s.entries[r.id]?.status === 'done' ? 1 : 0), 0);

/* ───────────── The learner's list ───────────── */

export function markSeen(id: ID) {
  if (store.get().seen.includes(id)) return;
  store.update((d) => {
    if (d.recs.some((r) => r.id === id)) d.seen.push(id);
  });
}

function teacherName(rec: Recommendation): LText {
  return getDb().teachers[rec.teacherId]?.name ?? { en: 'your teacher', ar: 'معلّمك' };
}

function finish(entry: Entry, rec: Recommendation) {
  const first = entry.status !== 'done';
  entry.status = 'done';
  entry.progress = rec.length;
  entry.finishedAt ??= nowIso();
  return first;
}

/** Tell the parent what was finished. Reads the committed state: drafts do not outlive an update. */
function tellFinished(id: ID) {
  const rec = store.get().recs.find((r) => r.id === id);
  if (!rec) return;
  const teacher = teacherName(rec);
  const watch = isWatch(rec);
  tellParent(
    'culture',
    {
      en: `${watch ? 'Watched' : 'Finished reading'} “${rec.title.en}” · recommended by ${teacher.en}`,
      ar: `${watch ? 'شاهد' : 'أنهى قراءة'} «${rec.title.ar}» · بترشيح من ${teacher.ar}`,
    },
    `/lifestyle/culture/${rec.id}`,
  );
}

/** Put a recommendation on the list, or move it between Want / Now / Finished. */
export function setListStatus(id: ID, status: ListStatus) {
  let finished = false;
  store.update((d) => {
    const rec = d.recs.find((r) => r.id === id);
    if (!rec) return;
    const entry = (d.entries[id] ??= { status: 'want', progress: 0, addedAt: nowIso() });
    if (!d.seen.includes(id)) d.seen.push(id);
    if (status === 'done') {
      finished = finish(entry, rec);
      return;
    }
    if (entry.status === 'done') {
      // reopened: the finish date and what was written about it no longer apply
      delete entry.finishedAt;
      if (entry.progress >= rec.length) entry.progress = 0;
    }
    entry.status = status;
    if (status === 'want') entry.progress = Math.min(entry.progress, rec.length);
  });
  if (finished) tellFinished(id);
}

export function removeFromList(id: ID) {
  store.update((d) => {
    delete d.entries[id];
  });
}

/** Record the page (or minute) reached. Reaching the end finishes it. Returns true when it did. */
export function logProgress(id: ID, value: number): boolean {
  let finished = false;
  store.update((d) => {
    const rec = d.recs.find((r) => r.id === id);
    if (!rec) return;
    const entry = (d.entries[id] ??= { status: 'now', progress: 0, addedAt: nowIso() });
    const progress = Math.max(0, Math.min(rec.length, Math.round(value)));
    if (progress >= rec.length) {
      finished = finish(entry, rec);
      return;
    }
    entry.progress = progress;
    entry.status = 'now';
    delete entry.finishedAt;
  });
  if (finished) tellFinished(id);
  return finished;
}

/** Rate it and keep a short reflection; `send` delivers it to the teacher who recommended it. */
export function saveReflection(id: ID, rating: number, text: string, send: boolean) {
  store.update((d) => {
    const entry = d.entries[id];
    if (!entry) return;
    entry.rating = Math.max(1, Math.min(5, Math.round(rating)));
    const body = text.trim();
    if (body) entry.reflection = body;
    else delete entry.reflection;
    // a rewritten reflection has not been answered yet
    delete entry.reply;
    if (send) entry.sentAt = nowIso();
  });
}

export function setGoal(goal: number | null) {
  store.update((d) => {
    d.goal = goal == null ? null : Math.max(1, Math.min(60, Math.round(goal)));
  });
}

/* ───────────── School library ───────────── */

/** Hold a copy for two school days. Returns nothing when no copy is free. */
export function reserveCopy(id: ID): Reservation | undefined {
  let made: Reservation | undefined;
  store.update((d) => {
    const rec = d.recs.find((r) => r.id === id);
    if (!rec?.library || rec.library.available < 1 || d.reservations[id]) return;
    rec.library.available -= 1;
    const now = new Date();
    made = { at: now.toISOString(), pickupBy: relIso({ d: schoolDaysAhead(now, 2), t: '14:00' }, now), code: `LIB-${1000 + Math.floor(Math.random() * 9000)}` };
    d.reservations[id] = made;
    d.entries[id] ??= { status: 'want', progress: 0, addedAt: now.toISOString() };
    if (!d.seen.includes(id)) d.seen.push(id);
  });
  return made;
}

export function cancelReservation(id: ID) {
  store.update((d) => {
    if (!d.reservations[id]) return;
    delete d.reservations[id];
    const rec = d.recs.find((r) => r.id === id);
    if (rec?.library) rec.library.available = Math.min(rec.library.copies, rec.library.available + 1);
  });
}

/* ───────────── Events ───────────── */

const EVENT_LINK = (id: ID) => `/lifestyle/culture?event=${id}`;

function take(event: CultureEvent): boolean {
  if (event.going) return true;
  if (event.seats != null && event.taken >= event.seats) return false;
  event.going = true;
  event.taken += 1;
  return true;
}

/** RSVP to an open event or book a seat. Returns false when it is full. */
export function attendEvent(id: ID): boolean {
  let ok = false;
  let fresh = false;
  store.update((d) => {
    const event = d.events.find((e) => e.id === id);
    if (!event || event.needsParent) return;
    const was = event.going;
    ok = take(event);
    if (ok && !was) {
      fresh = true;
      // a screening you booked belongs on the list
      if (event.kind === 'filmClub' && event.recId && d.recs.some((r) => r.id === event.recId)) {
        d.entries[event.recId] ??= { status: 'want', progress: 0, addedAt: nowIso() };
        if (!d.seen.includes(event.recId)) d.seen.push(event.recId);
      }
    }
  });
  const told = fresh ? store.get().events.find((e) => e.id === id) : undefined;
  if (told) {
    const seat = told.seats != null;
    tellParent('culture', { en: `${seat ? 'Booked a seat' : 'Is going'}: ${told.title.en}`, ar: `${seat ? 'حجز مقعداً' : 'سيحضر'}: ${told.title.ar}` }, EVENT_LINK(id));
  }
  return ok;
}

export function leaveEvent(id: ID) {
  store.update((d) => {
    const event = d.events.find((e) => e.id === id);
    if (!event?.going) return;
    event.going = false;
    event.taken = Math.max(0, event.taken - 1);
  });
}

/** Off-campus or paid events need the parent's yes before the seat is held. */
export function askEventPermission(id: ID) {
  const event = store.get().events.find((e) => e.id === id);
  if (!event?.needsParent || event.going) return;
  askParent({
    area: 'culture',
    kind: 'eventPermission',
    refId: id,
    title: { en: `Permission to attend: ${event.title.en}`, ar: `الإذن بحضور: ${event.title.ar}` },
    detail: { en: `${event.venue.en} · by school bus`, ar: `${event.venue.ar} · بحافلة المدرسة` },
    amount: event.fee,
    link: EVENT_LINK(id),
  });
}

onParentDecision('culture', (request) => {
  if (request.kind !== 'eventPermission' || request.status !== 'approved' || !request.refId) return;
  store.update((d) => {
    const event = d.events.find((e) => e.id === request.refId);
    if (event) take(event);
  });
});
