import type { ID, LText, Lang, Txt } from '@/data/types';
import { translate } from '@/i18n';
import { hash } from '@/lib/ids';
import { ME, type Group, type Space, type SpaceKey } from './types';

/**
 * Everything classmates and teachers "say" in the community. No line lives in code: each one is a key
 * in the community i18n namespace and is stored in both languages, so a conversation re-renders in the
 * other language when the learner switches.
 */

type Params = Record<string, string | number>;
type BothParams = { en: Params; ar: Params };

/** Resolve bilingual values (names, titles) into one param set per language. */
export function both(values: Record<string, Txt | number>): BothParams {
  const pick = (lang: Lang): Params => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === 'object' ? v[lang] || v.en : v]));
  return { en: pick('en'), ar: pick('ar') };
}

/** A community string in both languages. */
export function line(key: string, params?: BothParams): LText {
  return { en: translate('en', `community.${key}`, params?.en), ar: translate('ar', `community.${key}`, params?.ar) };
}

export interface ScriptedLine {
  from: ID;
  body: LText;
  replyTo?: { from: ID; body: Txt };
}
export interface PlannedLine extends ScriptedLine {
  /** Milliseconds after the learner's message. */
  delay: number;
}

/* ───────────── Open spaces ───────────── */

interface AmbientDef {
  k: string;
  by: ID;
  /** Answers the previous line of the pool (shown as a quoted reply). */
  re?: boolean;
}

/** One running conversation per space; the space's cursor walks through it and wraps around. */
export const SPACE_SCRIPT: Record<SpaceKey, AmbientDef[]> = {
  class: [
    { k: 'a1', by: 'cm-3' },
    { k: 'a2', by: 'cm-1', re: true },
    { k: 'a3', by: 'cm-14' },
    { k: 'a4', by: 'cm-5', re: true },
    { k: 'a5', by: 'cm-12' },
    { k: 'a6', by: 't-math' },
    { k: 'a7', by: 'cm-8' },
    { k: 'a8', by: 'cm-6', re: true },
  ],
  school: [
    { k: 'a1', by: 'cm-10' },
    { k: 'a2', by: 'cm-4', re: true },
    { k: 'a3', by: 'cm-13' },
    { k: 'a4', by: 'cm-7' },
    { k: 'a5', by: 't-ar' },
    { k: 'a6', by: 'cm-1' },
    { k: 'a7', by: 'cm-11' },
  ],
  math: [
    { k: 'a1', by: 'cm-7' },
    { k: 'a2', by: 'cm-3', re: true },
    { k: 'a3', by: 'cm-10' },
    { k: 'a4', by: 't-math', re: true },
    { k: 'a5', by: 'cm-12' },
    { k: 'a6', by: 'cm-5' },
    { k: 'a7', by: 'cm-1', re: true },
  ],
  physics: [
    { k: 'a1', by: 'cm-14' },
    { k: 'a2', by: 'cm-2', re: true },
    { k: 'a3', by: 'cm-9' },
    { k: 'a4', by: 't-phys', re: true },
    { k: 'a5', by: 'cm-3' },
    { k: 'a6', by: 'cm-11' },
  ],
  chemistry: [
    { k: 'a1', by: 'cm-13' },
    { k: 'a2', by: 'cm-1', re: true },
    { k: 'a3', by: 'cm-15' },
    { k: 'a4', by: 'cm-4', re: true },
    { k: 'a5', by: 't-chem' },
    { k: 'a6', by: 'cm-6' },
  ],
  exam: [
    { k: 'a1', by: 'cm-8' },
    { k: 'a2', by: 'cm-6', re: true },
    { k: 'a3', by: 'cm-14' },
    { k: 'a4', by: 't-math' },
    { k: 'a5', by: 'cm-9' },
    { k: 'a6', by: 'cm-11' },
    { k: 'a7', by: 'cm-4' },
  ],
  lang: [
    { k: 'a1', by: 'cm-2' },
    { k: 'a2', by: 'cm-12', re: true },
    { k: 'a3', by: 'cm-15' },
    { k: 'a4', by: 't-eng', re: true },
    { k: 'a5', by: 'cm-3' },
    { k: 'a6', by: 't-ar' },
  ],
};

/** The next line of a space's conversation. Consecutive cursors never give the same line. */
export function nextSpaceLine(key: SpaceKey, cursor: number): ScriptedLine {
  const pool = SPACE_SCRIPT[key];
  const i = cursor % pool.length;
  const def = pool[i];
  const text = (d: AmbientDef) => line(`script.space.${key}.${d.k}`);
  const prev = def.re && i > 0 ? pool[i - 1] : undefined;
  return { from: def.by, body: text(def), replyTo: prev ? { from: prev.by, body: text(prev) } : undefined };
}

const isQuestion = (text: string) => /[?؟]/.test(text);

export const REACT_POOL = { q: 4, s: 4 } as const;

/**
 * What happens after the learner posts in an open space: a like or two, and — for every question
 * and every other remark — an answer that quotes the learner's message.
 */
export function planSpaceReaction(space: Space, text: string, me: LText, classmates: ID[], rnd: () => number = Math.random): { likes: number; likeDelay: number; reply?: PlannedLine } {
  const n = space.messages.reduce((count, m) => count + (m.from === ME && !m.system ? 1 : 0), 0);
  const question = isQuestion(text);
  const likes = 1 + (n % 2);
  const likeDelay = 1800 + Math.round(rnd() * 1200);
  if (!question && n % 2 === 1) return { likes, likeDelay };
  const index = (question ? n : n >> 1) % (question ? REACT_POOL.q : REACT_POOL.s);
  const key = `${question ? 'q' : 's'}${index + 1}`;
  // the fourth answer to a question comes from the teacher who moderates the space
  const teacher = question && index === 3 ? space.moderators[0] : undefined;
  const from = teacher ?? classmates[(n * 3 + 1) % Math.max(1, classmates.length)];
  if (!from) return { likes, likeDelay };
  return { likes, likeDelay, reply: { delay: 3000 + Math.round(rnd() * 2000), from, body: line(`script.react.${key}`, both({ name: me })), replyTo: { from: ME, body: text } } };
}

/* ───────────── Study groups ───────────── */

export const GROUP_POOL = { greet: 3, joined: 4, split: 3, study: 3, agree: 5, answer: 4, due: 2, late: 2, file: 3, follow: 3, ambient: 4 } as const;
export type GroupPool = keyof typeof GROUP_POOL;

export function groupLine(pool: GroupPool, n: number, params?: BothParams): LText {
  return line(`script.group.${pool}.l${(Math.abs(n) % GROUP_POOL[pool]) + 1}`, params);
}

const GREETING = /^\s*(?:(?:hi|hello|hey|good (?:morning|evening|afternoon)|salam)\b|مرحبا|أهلا|اهلا|هلا|السلام|صباح|مساء)/i;

export interface GroupContext {
  /** The learner's first name. */
  me: LText;
  assignment?: { title: LText; open: boolean; overdue: boolean; dueSoon: boolean };
}

/**
 * Classmates answer the learner: one member after 2–3.5 s, sometimes a second one right behind.
 * The line fits what was sent — a greeting, a file, a question — or what the group needs next:
 * splitting the work while nobody has taken a step, a nudge when the due date is close.
 */
export function planGroupReplies(group: Group, text: string, hasFiles: boolean, ctx: GroupContext, rnd: () => number = Math.random): PlannedLine[] {
  const mates = group.members.filter((m) => m !== ME);
  if (!mates.length) return [];
  const c = group.cursor;
  const a = ctx.assignment;
  const params = both({ name: ctx.me, title: a?.title ?? '' });
  const unclaimed = group.plan.length > 0 && !group.plan.some((s) => s.assignee);

  let pool: GroupPool;
  if (hasFiles) pool = 'file';
  else if (GREETING.test(text)) pool = 'greet';
  else if (isQuestion(text)) pool = 'answer';
  else if (a?.open && (a.overdue || a.dueSoon) && c % 3 === 2) pool = a.overdue ? 'late' : 'due';
  else if (unclaimed && c % 3 === 0) pool = a ? 'split' : 'study';
  else pool = 'agree';

  // pools picked on every third message advance once per round, so the same line never comes back next time
  const paced = pool === 'split' || pool === 'study' || pool === 'due' || pool === 'late';
  const delay = 2000 + Math.round(rnd() * 1400);
  const out: PlannedLine[] = [{ delay, from: mates[c % mates.length], body: groupLine(pool, paced ? Math.floor(c / 3) : c, params) }];
  if (mates.length > 1 && c % 2 === 0 && pool !== 'due' && pool !== 'late') {
    const echo = pool === 'greet' || pool === 'file' ? groupLine(pool, c + 2, params) : groupLine('follow', c >> 1, params);
    out.push({ delay: delay + 1300 + Math.round(rnd() * 500), from: mates[(c + 1) % mates.length], body: echo });
  }
  return out;
}

/* ───────────── Who studies what ───────────── */

const CORE: Record<ID, ID[]> = {
  'c-math': ['cm-1', 'cm-2', 'cm-3'],
  'c-phys': ['cm-4', 'cm-5'],
  'c-chem': ['cm-7', 'cm-10', 'cm-12'],
  'c-cs': ['cm-11', 'cm-14', 'cm-15'],
};

/** The classmates suggested first for a course (a stable subset — the seed has no enrolment per classmate). */
export function courseMates(courseId: ID, classmateIds: ID[]): Set<ID> {
  return new Set(classmateIds.filter((id) => CORE[courseId]?.includes(id) || hash(`${courseId}:${id}`) % 5 < 2));
}

/** Seeded classmates whose name takes the feminine verb form in Arabic system lines. */
const FEMININE = new Set<ID>(['cm-1', 'cm-4', 'cm-6', 'cm-7', 'cm-9', 'cm-12', 'cm-14']);
export const isFeminine = (id: ID) => FEMININE.has(id);
