import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce } from 'immer';
import type { ID } from '@/data/types';
import { onDemoReset } from '@/state/bridge';

/**
 * Feature-local state of the Live module: reminders the learner switched on and what happened inside
 * each classroom companion. Everything here is something a refresh must not lose; purely visual state
 * (open tab, floating reactions, the slide being browsed) stays in the components.
 */

export type LiveFilter = 'upcoming' | 'recorded' | 'missed';

/** Seconds since the learner first entered the room — the clock the whole class script runs on. */
export type Offset = number;

export interface SentMessage {
  id: string;
  text: string;
  at: Offset;
}
export interface HandRaise {
  at: Offset;
  /** Lowered by the learner before the teacher reacted. */
  cancelled?: boolean;
}
export interface RoomData {
  /** Epoch ms of the first entry; scripted events are offsets from this moment. */
  enteredAt: number;
  /** Choices made on the pre-join sheet (the real app hands them to the meeting app). */
  mic: boolean;
  cam: boolean;
  sent: SentMessage[];
  votes: Record<string, { option: number; at: Offset }>;
  hands: HandRaise[];
  /** The learner's whiteboard strokes: flat [x0, y0, x1, y1, …] in board units. */
  strokes: number[][];
  /** When the learner first drew after being invited (the teacher reacts to it). */
  drewAt?: Offset;
  /** Set when the learner left or the class ended — the room then shows the summary. */
  finished?: { ended: boolean; at: number };
}

interface LiveStore {
  reminders: Record<ID, true>;
  filter: LiveFilter;
  rooms: Record<ID, RoomData>;
}

const initial: LiveStore = { reminders: {}, filter: 'upcoming', rooms: {} };

export const useLive = create<LiveStore>()(persist(() => ({ ...initial }), { name: 'misct.live', version: 1 }));

onDemoReset(() => useLive.setState({ ...initial }, true));

const update = (recipe: (draft: LiveStore) => void) => useLive.setState(produce(recipe));
const room = (draft: LiveStore, id: ID): RoomData | undefined => draft.rooms[id];

export const roomClock = (data: RoomData): Offset => Math.max(0, (Date.now() - data.enteredAt) / 1000);

/* ───────────── Live tab ───────────── */

export function setLiveFilter(filter: LiveFilter) {
  useLive.setState({ filter });
}

/** Returns true when the reminder is now on. */
export function toggleReminder(sessionId: ID): boolean {
  const on = !useLive.getState().reminders[sessionId];
  update((d) => {
    if (on) d.reminders[sessionId] = true;
    else delete d.reminders[sessionId];
  });
  return on;
}

/* ───────────── Classroom companion ───────────── */

/**
 * Called when the learner joins. Re-entering a class that is still running keeps its history (chat,
 * votes, board) and the script carries on from where the clock is now; a new sitting starts clean.
 */
export function enterRoom(sessionId: ID, sessionStartsAt: number, prefs?: { mic: boolean; cam: boolean }) {
  update((d) => {
    const cur = d.rooms[sessionId];
    if (cur && !cur.finished?.ended && cur.enteredAt >= sessionStartsAt) {
      delete cur.finished;
      if (prefs) Object.assign(cur, prefs);
      return;
    }
    d.rooms[sessionId] = { enteredAt: Date.now(), mic: prefs?.mic ?? false, cam: prefs?.cam ?? false, sent: [], votes: {}, hands: [], strokes: [] };
  });
}

export function sendRoomMessage(sessionId: ID, text: string) {
  update((d) => {
    const r = room(d, sessionId);
    if (r) r.sent.push({ id: `me-${r.sent.length}`, text, at: roomClock(r) });
  });
}

export function voteInPoll(sessionId: ID, pollId: string, option: number) {
  update((d) => {
    const r = room(d, sessionId);
    if (r && !r.votes[pollId]) r.votes[pollId] = { option, at: roomClock(r) };
  });
}

export function raiseHand(sessionId: ID) {
  update((d) => {
    const r = room(d, sessionId);
    if (r) r.hands.push({ at: roomClock(r) });
  });
}
export function lowerHand(sessionId: ID) {
  update((d) => {
    const last = room(d, sessionId)?.hands.at(-1);
    if (last) last.cancelled = true;
  });
}

export function addBoardStroke(sessionId: ID, points: number[]) {
  update((d) => {
    const r = room(d, sessionId);
    if (!r) return;
    r.strokes.push(points);
    r.drewAt ??= roomClock(r);
  });
}
export function undoBoardStroke(sessionId: ID) {
  update((d) => void room(d, sessionId)?.strokes.pop());
}
export function clearBoardStrokes(sessionId: ID) {
  update((d) => {
    const r = room(d, sessionId);
    if (r) r.strokes = [];
  });
}

/** The learner left (ended = false) or the teacher closed the class (ended = true). */
export function finishRoom(sessionId: ID, ended: boolean) {
  update((d) => {
    const r = room(d, sessionId);
    if (!r) return;
    r.finished = { ended, at: Date.now() };
    const last = r.hands.at(-1);
    if (last && roomClock(r) < last.at + HAND_REPLY_SEC) last.cancelled = true;
  });
}

/** Seconds between raising a hand and the teacher calling on the learner. */
export const HAND_REPLY_SEC = 6;
