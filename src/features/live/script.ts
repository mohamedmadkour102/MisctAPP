import type { ID, Tone } from '@/data/types';
import type { TFn } from '@/i18n';
import { hash, prng } from '@/lib/ids';
import { HAND_REPLY_SEC, type Offset, type RoomData } from './store';

/**
 * The scripted class. Everything the room shows — chat, the teacher's slide, polls, the whiteboard,
 * raised hands — is a pure function of "seconds since the learner entered" plus what the learner did.
 * One ticking clock drives the whole room, a refresh or a re-entry lands exactly where the class is
 * now, and switching language re-renders every line in the new language.
 */

export interface Cast {
  teacher: string;
  /** The learner's first name, used when the teacher addresses them. */
  me: string;
  classmates: { id: ID; name: string; tone: Tone }[];
  agenda: string[];
}

/* ───────────── Timing ───────────── */

export const SLIDE_SEC = 27;
export const POLL_ONE_AT = 20;
export const POLL_TWO_AT = 95;
export const BOARD_INVITE_AT = 60;
const REPLY_SEC = 6;
const AMBIENT_GAP = 36;
const AMBIENT_MAX = 20;

/** Slides: title, one per agenda item, wrap-up. */
export const slideCount = (cast: Cast) => cast.agenda.length + 2;

/** The class was already running when the learner joined, so the teacher is past the title slide. */
export function teacherSlide(elapsed: Offset, cast: Cast): number {
  return Math.min(slideCount(cast) - 1, 1 + Math.floor(Math.max(0, elapsed) / SLIDE_SEC));
}

/** A few seconds after the wrap-up slide comes up (clear of the scripted lines around it). */
const wrapUpAt = (cast: Cast) => cast.agenda.length * SLIDE_SEC + 7;
const ambientStart = (cast: Cast) => Math.max(wrapUpAt(cast), 102) + 24;
const ambientAsker = (k: number, cast: Cast) => (k + 2) % Math.max(1, cast.classmates.length);

/* ───────────── Chat ───────────── */

export interface ChatItem {
  id: string;
  at: Offset;
  from: 'teacher' | 'classmate' | 'me' | 'system';
  /** Index into cast.classmates when from = 'classmate'. */
  who?: number;
  text: string;
  typing?: boolean;
}

const isQuestion = (text: string) => /[?؟]/.test(text);
/** Classmates are listed as "Yousef H." — the teacher calls them by first name. */
const firstName = (name: string) => name.split(' ')[0];

/** Whether the teacher answers the learner's n-th message: every question, and every third remark. */
const teacherReplies = (text: string, index: number) => isQuestion(text) || index % 3 === 0;

export function buildChat(t: TFn, cast: Cast, room: RoomData, elapsed: Offset, extra: ChatItem[] = []): ChatItem[] {
  const out: ChatItem[] = [];
  const s = (key: string, params?: Record<string, string | number>) => t(`live.script.${key}`, { name: cast.me, ...params });
  const mates = cast.classmates.length;
  const teacher = (id: string, at: Offset, text: string) => out.push({ id, at, from: 'teacher', text });
  const mate = (id: string, at: Offset, who: number, text: string) => {
    if (mates) out.push({ id, at, from: 'classmate', who: who % mates, text });
  };

  // Before the learner joined
  teacher('s-welcome', -170, s('welcome'));
  mate('s-hello', -120, 0, s('hello'));
  mate('s-slides', -45, 1, s('slidesClear'));
  out.push({ id: 's-joined', at: 0, from: 'system', text: t('live.room.chat.joined') });

  // The lesson
  teacher('s-greet', 4, cast.agenda.length ? s('greet', { item: cast.agenda[0] }) : s('greetPlain'));
  mate('s-ask-repeat', 11, 2, s('askRepeat'));
  teacher('s-answer-repeat', 17, s('answerRepeat'));
  teacher('s-poll-1', POLL_ONE_AT + 1, s('pollOne'));
  teacher('s-watch-board', 34, s('watchBoard'));
  mate('s-clearer', 43, 3, s('clearer'));
  mate('s-ask-quiz', 47, 4, s('askQuiz'));
  teacher('s-answer-quiz', 51, s('answerQuiz'));
  teacher('s-invite', BOARD_INVITE_AT, s('invite'));
  if (mates) teacher('s-call-on', 72, s('callOn', { classmate: firstName(cast.classmates[1 % mates].name) }));
  mate('s-different', 76, 1, s('differentAnswer'));
  if (mates) teacher('s-answer-different', 84, s('answerDifferent'));
  mate('s-ask-slides', 91, 0, s('askSlides'));
  teacher('s-poll-2', POLL_TWO_AT + 1, s('pollTwo'));
  teacher('s-answer-slides', 102, s('answerSlides'));

  // Each slide change is announced
  for (let k = 1; k < cast.agenda.length; k++) teacher(`s-move-${k}`, k * SLIDE_SEC + 1, s(k % 2 ? 'moveOnA' : 'moveOnB', { item: cast.agenda[k] }));
  teacher('s-wrap', wrapUpAt(cast), s('wrapUp'));

  // Open questions until the class ends
  const start = ambientStart(cast);
  for (let k = 0; k < AMBIENT_MAX && start + k * AMBIENT_GAP <= elapsed; k++) {
    const at = start + k * AMBIENT_GAP;
    mate(`s-amb-q-${k}`, at, ambientAsker(k, cast), s(`ambient.q${k % 4}`));
    if (mates) teacher(`s-amb-a-${k}`, at + 8, s(`ambient.a${k % 4}`));
  }

  // What the learner did
  let questions = 0;
  let remarks = 0;
  room.sent.forEach((m, i) => {
    out.push({ id: m.id, at: m.at, from: 'me', text: m.text });
    if (!teacherReplies(m.text, i)) return;
    const key = isQuestion(m.text) ? `replyQ${questions++ % 3}` : `replyS${remarks++ % 2}`;
    if (elapsed >= m.at + REPLY_SEC) teacher(`r-${m.id}`, m.at + REPLY_SEC, s(key));
    else if (elapsed >= m.at + 2) out.push({ id: `typing-${m.id}`, at: m.at + 2, from: 'teacher', text: '', typing: true });
  });
  room.hands.forEach((h, i) => {
    if (!h.cancelled) teacher(`hand-${i}`, h.at + HAND_REPLY_SEC, s('goAhead'));
  });
  if (room.drewAt != null) teacher('s-board-praise', room.drewAt + 4, s('boardPraise'));

  out.push(...extra);
  return out.filter((m) => m.from === 'me' || m.at <= elapsed).sort((a, b) => a.at - b.at);
}

/* ───────────── Hands & reactions ───────────── */

export function handRaised(room: RoomData, elapsed: Offset): boolean {
  const last = room.hands.at(-1);
  return !!last && !last.cancelled && elapsed < last.at + HAND_REPLY_SEC;
}

/** Indexes of classmates whose hand is up right now. */
export function classmateHands(elapsed: Offset, cast: Cast): Set<number> {
  const up = new Set<number>();
  const mates = cast.classmates.length;
  if (!mates) return up;
  if (elapsed >= 65 && elapsed < 72) up.add(1 % mates);
  const k = Math.floor((elapsed - ambientStart(cast) + 7) / AMBIENT_GAP);
  if (k >= 0 && k < AMBIENT_MAX && k % 2 === 1) {
    const ask = ambientStart(cast) + k * AMBIENT_GAP;
    if (elapsed >= ask - 7 && elapsed < ask) up.add(ambientAsker(k, cast));
  }
  return up;
}

export type ReactionKind = 'thumb' | 'heart' | 'clap' | 'idea';

/** Reactions classmates send between two ticks of the clock. */
export function classmateReactions(prev: Offset, now: Offset, cast: Cast): ReactionKind[] {
  const fixed: [Offset, ReactionKind][] = [
    [19, 'thumb'],
    [44, 'clap'],
    [45.5, 'thumb'],
    [56, 'idea'],
    [103, 'heart'],
    [wrapUpAt(cast) + 3, 'clap'],
    [wrapUpAt(cast) + 4.5, 'thumb'],
  ];
  const out = fixed.filter(([at]) => at > prev && at <= now).map(([, kind]) => kind);
  const start = ambientStart(cast);
  for (let k = 0; k < AMBIENT_MAX; k++) {
    const at = start + k * AMBIENT_GAP + 10;
    if (at > now) break;
    if (at > prev) out.push(k % 2 ? 'thumb' : 'heart');
  }
  return out;
}

/* ───────────── Announcements (toasts) ───────────── */

export type Announcement = 'poll' | 'invite' | 'calledOn';

export function announcements(prev: Offset, now: Offset, room: RoomData): Announcement[] {
  const events: [Offset, Announcement][] = [
    [POLL_ONE_AT, 'poll'],
    [POLL_TWO_AT, 'poll'],
    [BOARD_INVITE_AT, 'invite'],
    ...room.hands.filter((h) => !h.cancelled).map((h): [Offset, Announcement] => [h.at + HAND_REPLY_SEC, 'calledOn']),
  ];
  return events.filter(([at]) => at > prev && at <= now).map(([, kind]) => kind);
}

/* ───────────── Polls ───────────── */

export interface PollDef {
  id: string;
  at: Offset;
  question: string;
  options: string[];
  /** How the rest of the class tends to answer. */
  weights: number[];
}

export function buildPolls(t: TFn, cast: Cast): PollDef[] {
  const p = (key: string) => t(`live.room.poll.${key}`);
  const parts = cast.agenda.length >= 2 ? cast.agenda.slice(0, 4) : [p('two.a'), p('two.b'), p('two.c')];
  return [
    { id: 'p1', at: POLL_ONE_AT, question: p('one.q'), options: [p('one.a'), p('one.b'), p('one.c'), p('one.d')], weights: [0.3, 0.38, 0.24, 0.08] },
    { id: 'p2', at: POLL_TWO_AT, question: p('two.q'), options: parts, weights: [0.22, 0.4, 0.26, 0.12].slice(0, parts.length) },
  ];
}

export interface PollResults {
  counts: number[];
  total: number;
  /** false while classmates' votes are still coming in. */
  settled: boolean;
}

const SETTLE_SEC = 9;

/**
 * Every classmate is a deterministic voter: about half had voted before the learner did, most of the
 * rest answer within the next few seconds, a few never do. Counts only ever go up, so the bars keep
 * shifting for a moment after the learner votes and then hold still.
 */
export function pollResults(poll: PollDef, vote: { option: number; at: Offset }, elapsed: Offset, classSize: number): PollResults {
  const dt = Math.max(0, elapsed - vote.at);
  const others = Math.max(6, classSize - 2);
  const rand = prng(hash(poll.id) + others);
  const weightSum = poll.weights.reduce((a, b) => a + b, 0);
  const counts = poll.options.map(() => 0);
  for (let voter = 0; voter < others; voter++) {
    const when = rand();
    let pick = rand() * weightSum;
    let option = 0;
    while (option < poll.weights.length - 1 && pick > poll.weights[option]) pick -= poll.weights[option++];
    const arrives = when < 0.5 ? 0 : when < 0.92 ? ((when - 0.5) / 0.42) * SETTLE_SEC : Number.POSITIVE_INFINITY;
    if (arrives <= dt) counts[option]++;
  }
  counts[vote.option] = (counts[vote.option] ?? 0) + 1;
  return { counts, total: counts.reduce((a, b) => a + b, 0), settled: dt >= SETTLE_SEC };
}

/* ───────────── Whiteboard ───────────── */

export const BOARD_W = 1000;
export const BOARD_H = 600;

export interface BoardStroke {
  id: string;
  /** A path, or a point when `dot` is set. */
  d?: string;
  dot?: [number, number];
  at: Offset;
  dur: number;
  ink: 'axis' | 'curve' | 'tangent';
}

/** A curve with a single maximum, a point on its rising side and the tangent there. */
export const PEAK: [number, number] = [490, 142];

export function teacherStrokes(room: RoomData): BoardStroke[] {
  const strokes: BoardStroke[] = [
    { id: 'axis-x', d: 'M80 500 L940 500', at: 35, dur: 2, ink: 'axis' },
    { id: 'axis-y', d: 'M140 560 L140 60', at: 37, dur: 2, ink: 'axis' },
    { id: 'curve', d: 'M170 480 C330 40 620 40 800 420', at: 39.5, dur: 5, ink: 'curve' },
    { id: 'point-a', dot: [280, 268], at: 45.5, dur: 0.5, ink: 'tangent' },
    { id: 'tangent-a', d: 'M200 373 L360 163', at: 46, dur: 3, ink: 'tangent' },
  ];
  if (room.drewAt != null) {
    strokes.push({ id: 'tangent-peak', d: `M330 ${PEAK[1]} L650 ${PEAK[1]}`, at: room.drewAt + 5, dur: 2.5, ink: 'tangent' }, { id: 'point-peak', dot: PEAK, at: room.drewAt + 7.5, dur: 0.5, ink: 'tangent' });
  }
  return strokes;
}
