import type { Day, ID, ISO, LText } from '@/data/types';
import { createLifeStore } from '../kit';
import { askParent, onParentDecision, tellParent, useParentLink, type ParentRequest } from '../parent';
import { seedSports, sessionsFor, starterPlan } from './seed';
import type { AbsenceReason, Answer, Feel, Fixture, Plan, PlanDay, Program, Session, SessionKind, SportsState } from './types';

const store = createLifeStore<SportsState>('sports', 1, seedSports);

export const useSports = store.use;
export const getSports = store.get;

const ROOT = '/lifestyle/sports';
const nowIso = () => new Date().toISOString();
const L = (en: string, ar: string): LText => ({ en, ar });

/* ───────────── Reading ───────────── */

export const MATCH_MINUTES = 100;

export const isMine = (p: Program) => p.status !== 'none';
export const endOf = (at: ISO, durationMin: number) => new Date(at).getTime() + durationMin * 60_000;

/** The learner is in the squad of the team a fixture belongs to. */
export function inSquad(state: SportsState, programId: ID = state.team.programId): boolean {
  return state.programs.some((p) => p.id === programId && p.status === 'member');
}

export function planProgress(plan: Plan): { done: number; total: number; percent: number } {
  let done = 0;
  let total = 0;
  for (const d of plan.days) {
    total += d.exercises.length;
    done += d.exercises.reduce((n, e) => n + (e.done ? 1 : 0), 0);
  }
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export const dayDone = (d: PlanDay) => d.exercises.length > 0 && d.exercises.every((e) => e.done);

export const fixtureTitle = (f: Fixture): LText => L(`Match vs ${f.opponent.en}`, `مباراة ضد ${f.opponent.ar}`);

/** A session or a match, in the one shape the week list and the "next up" card need. */
export interface WeekItem {
  key: string;
  source: 'session' | 'fixture';
  id: ID;
  kind: SessionKind;
  programId: ID;
  title: LText;
  short: LText;
  at: ISO;
  durationMin: number;
  place: LText;
  coachId: ID;
  bring: LText[];
  focus?: LText;
  note?: LText;
  competition?: LText;
  home?: boolean;
  meetBeforeMin?: number;
  answer?: Answer;
  /** The coach expects an answer (not a timetabled lesson, not a try-out the learner booked). */
  answerable: boolean;
}

/** A match in the shape of a week item. Only squad members are asked whether they come. */
export function fixtureItem(state: SportsState, f: Fixture): WeekItem {
  const coachId = state.programs.find((p) => p.id === f.programId)?.coachId ?? '';
  const title = fixtureTitle(f);
  const squad = inSquad(state, f.programId);
  return { key: `f:${f.id}`, source: 'fixture', id: f.id, kind: 'match', programId: f.programId, title, short: title, at: f.at, durationMin: MATCH_MINUTES, place: f.place, coachId, bring: squad ? f.bring : [], note: f.note, competition: f.competition, home: f.home, meetBeforeMin: squad ? f.meetBeforeMin : undefined, answer: f.answer, answerable: squad && !f.result };
}

/** Everything of the learner's that has not finished yet, soonest first. */
export function upcomingItems(state: SportsState, now = Date.now()): WeekItem[] {
  const items: WeekItem[] = [];
  for (const s of state.sessions) {
    if (endOf(s.at, s.durationMin) <= now) continue;
    items.push({ key: `s:${s.id}`, source: 'session', id: s.id, kind: s.kind, programId: s.programId, title: s.title, short: s.short, at: s.at, durationMin: s.durationMin, place: s.place, coachId: s.coachId, bring: s.bring, focus: s.focus, answer: s.answer, answerable: s.kind === 'training' || s.kind === 'academy' });
  }
  for (const f of state.fixtures) {
    if (f.result || endOf(f.at, MATCH_MINUTES) <= now || !inSquad(state, f.programId)) continue;
    items.push(fixtureItem(state, f));
  }
  return items.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

export const WEEK_MS = 7 * 24 * 60 * 60_000;

export interface SeasonNumbers {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  minutes: number;
  goals: number;
  assists: number;
  appearances: number;
}

export function seasonNumbers(fixtures: Fixture[]): SeasonNumbers {
  const s: SeasonNumbers = { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, minutes: 0, goals: 0, assists: 0, appearances: 0 };
  for (const f of fixtures) {
    if (!f.result) continue;
    s.played += 1;
    if (f.result.us > f.result.them) s.won += 1;
    else if (f.result.us === f.result.them) s.drawn += 1;
    else s.lost += 1;
    s.goalsFor += f.result.us;
    s.goalsAgainst += f.result.them;
    if (f.mine) {
      s.appearances += 1;
      s.minutes += f.mine.minutes;
      s.goals += f.mine.goals;
      s.assists += f.mine.assists;
    }
  }
  return s;
}

/* ───────────── Coming or not ───────────── */

function setAnswer(target: Session | Fixture, going: boolean, reason?: AbsenceReason): { changed: boolean; was?: Answer } {
  const was = target.answer;
  if (was && was.going === going && was.reason === reason) return { changed: false, was };
  target.answer = { going, reason: going ? undefined : reason, at: nowIso() };
  return { changed: true, was };
}

/**
 * "I'll be there" / "I can't make it". An absence is passed to the coach and the parent; changing
 * the answer back is passed on as well, so nobody is left with the wrong picture.
 */
export function answerEvent(source: 'session' | 'fixture', id: ID, going: boolean, title: LText, reason?: AbsenceReason) {
  const out: { tell: 'absent' | 'back' | null } = { tell: null };
  store.update((d) => {
    const target = source === 'session' ? d.sessions.find((s) => s.id === id) : d.fixtures.find((f) => f.id === id);
    if (!target) return;
    const { changed, was } = setAnswer(target, going, reason);
    if (!changed) return;
    if (!going) out.tell = 'absent';
    else if (was && !was.going) out.tell = 'back';
  });
  if (out.tell === 'absent') tellParent('sports', L(`Was told you cannot make it: ${title.en}`, `وصله إشعار بأنك لن تحضر: ${title.ar}`), ROOT);
  if (out.tell === 'back') tellParent('sports', L(`Was told you can attend after all: ${title.en}`, `وصله إشعار بأنك ستحضر: ${title.ar}`), ROOT);
}

/* ───────────── Programmes ───────────── */

/** School teams: joining starts with a try-out the coach offers. Booked at once. */
export function bookTryout(programId: ID, at: ISO) {
  const out: { name?: LText } = {};
  store.update((d) => {
    const p = d.programs.find((x) => x.id === programId);
    if (!p || p.group !== 'school' || p.compulsory || p.status === 'member') return;
    p.status = 'tryout';
    p.tryoutAt = at;
    d.sessions = d.sessions.filter((s) => s.programId !== programId);
    d.sessions.push({
      id: `s-${programId}-tryout`,
      programId,
      kind: 'tryout',
      title: L(`Try-out · ${p.name.en}`, `تجربة أداء · ${p.name.ar}`),
      short: L('Team try-out', 'تجربة أداء الفريق'),
      at,
      durationMin: p.slots[0]?.durationMin ?? 60,
      place: p.place,
      coachId: p.coachId,
      bring: p.bring,
      answer: { going: true, at: nowIso() },
    });
    out.name = { en: p.name.en, ar: p.name.ar };
  });
  if (out.name) tellParent('sports', L(`Was told you booked a try-out: ${out.name.en}`, `وصله إشعار بحجزك تجربة أداء: ${out.name.ar}`), `${ROOT}/programs/${programId}`);
}

export function cancelTryout(programId: ID) {
  store.update((d) => {
    const p = d.programs.find((x) => x.id === programId);
    if (!p || p.status !== 'tryout') return;
    p.status = 'none';
    p.tryoutAt = undefined;
    d.sessions = d.sessions.filter((s) => s.programId !== programId);
  });
}

/** Paid programmes need the parent: the request goes to the parent portal with the fee. */
export function requestEnrol(programId: ID) {
  const p = store.get().programs.find((x) => x.id === programId);
  if (!p || p.group !== 'extra' || p.status === 'member') return;
  askParent({
    area: 'sports',
    kind: 'programEnrol',
    refId: p.id,
    title: L(`Enrol in the ${p.name.en}`, `التسجيل في ${p.name.ar}`),
    detail: p.provider ? L(`${p.provider.en} · fee per term`, `${p.provider.ar} · رسوم الفصل`) : undefined,
    amount: p.fee,
    link: `${ROOT}/programs/${p.id}`,
  });
}

export function leaveProgram(programId: ID) {
  const out: { name?: LText } = {};
  store.update((d) => {
    const p = d.programs.find((x) => x.id === programId);
    if (!p || p.compulsory || p.status !== 'member') return;
    p.status = 'none';
    p.joinedAt = undefined;
    if (p.seatsLeft != null && p.seatsTotal != null) p.seatsLeft = Math.min(p.seatsTotal, p.seatsLeft + 1);
    d.sessions = d.sessions.filter((s) => s.programId !== programId);
    for (const f of d.fixtures) if (f.programId === programId) f.answer = undefined;
    if (d.plan?.programId === programId) d.plan = null;
    out.name = { en: p.name.en, ar: p.name.ar };
  });
  if (out.name) tellParent('sports', L(`Was told you left: ${out.name.en}`, `وصله إشعار بانسحابك من: ${out.name.ar}`), `${ROOT}/programs`);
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

onParentDecision('sports', (request) => {
  settle(request);
  if (request.kind !== 'programEnrol' || request.status !== 'approved' || !request.refId) return;
  store.update((d) => {
    const p = d.programs.find((x) => x.id === request.refId);
    if (!p || p.status === 'member') return;
    p.status = 'member';
    p.joinedAt = request.decidedAt ?? nowIso();
    if (p.seatsLeft != null) p.seatsLeft = Math.max(0, p.seatsLeft - 1);
    const fresh = sessionsFor(p as Program);
    d.sessions = d.sessions.filter((s) => s.programId !== p.id);
    d.sessions.push(...fresh);
    // the coach of a new group assigns a first week straight away
    if (!d.plan) d.plan = starterPlan(p as Program, new Date());
  });
});

/* ───────────── Training plan ───────────── */

/** Tick an exercise. Returns what the tick completed, so the screen can mark the moment once. */
export function toggleExercise(day: Day, exerciseId: ID): 'day' | 'week' | null {
  const out: { completed: 'day' | 'week' | null; report?: LText } = { completed: null };
  store.update((d) => {
    const plan = d.plan;
    const pd = plan?.days.find((x) => x.day === day);
    const e = pd?.exercises.find((x) => x.id === exerciseId);
    if (!plan || !pd || !e) return;
    e.done = !e.done;
    if (!e.done) {
      pd.feel = undefined;
      return;
    }
    if (!dayDone(pd)) return;
    out.completed = 'day';
    if (plan.days.every((x) => x.exercises.length === 0 || dayDone(x))) {
      out.completed = 'week';
      if (!plan.reported) {
        plan.reported = true;
        out.report = L(`Was told you completed week ${plan.week} of your training plan`, `وصله إشعار بإتمامك الأسبوع ${plan.week} من خطة التدريب`);
      }
    }
  });
  if (out.report) tellParent('sports', out.report, `${ROOT}/plan`);
  return out.completed;
}

export function setFeel(day: Day, feel: Feel) {
  store.update((d) => {
    const pd = d.plan?.days.find((x) => x.day === day);
    if (pd) pd.feel = feel;
  });
}
