import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce } from 'immer';
import type { FileRef, ID, Txt } from '@/data/types';
import { pickL, useLang } from '@/i18n';
import { hash, uid } from '@/lib/ids';
import { dayKey, daysBetween, parseDay, shiftDatesDeep } from '@/lib/time';
import { addNotification } from '@/state/actions';
import { onDemoReset } from '@/state/bridge';
import { getDb, mutate } from '@/state/db';
import { useDemo } from '@/state/demo';
import { both, groupLine, line, nextSpaceLine, type ScriptedLine } from './script';
import { seedCommunity } from './seed';
import { ME, type ChatMessage, type CommunityState, type Group, type HubTab, type Invitation, type PlanStep, type ReportReason, type Space } from './types';

/**
 * Feature-local state of the Community module: the learner's study groups, pending invitations and
 * the open student spaces. Seeded per demo scenario, persisted, and restored by "Reset demo".
 * Screens own their timers; this file only applies what arrives.
 */

const fresh = () => seedCommunity(useDemo.getState().scenario);

export const useCommunity = create<CommunityState>()(persist(fresh, { name: 'misct.community', version: 1, migrate: () => fresh() }));

onDemoReset((scenario) => useCommunity.setState(seedCommunity(scenario), true));

const update = (recipe: (draft: CommunityState) => void) => useCommunity.setState(produce(recipe));
const nowIso = () => new Date().toISOString();
const MAX_MESSAGES = 160;

function push(list: ChatMessage[], message: ChatMessage) {
  list.push(message);
  if (list.length > MAX_MESSAGES) list.splice(0, list.length - MAX_MESSAGES);
}

/** A classmate who was invited becomes a member (with the system line everyone sees). */
function admit(group: Group, memberId: ID) {
  group.joining = group.joining.filter((x) => x !== memberId);
  if (group.members.includes(memberId)) return;
  group.members.push(memberId);
  push(group.messages, { id: uid('cm'), from: memberId, body: '', at: nowIso(), system: { type: 'joined', who: memberId } });
}

/**
 * Keep the stored community current: a store seeded for another scenario is replaced, dates from an
 * earlier day move forward by whole days, and classmates who were still "joining" when the app was
 * closed are in the group now.
 */
function settle() {
  const state = useCommunity.getState();
  if (state.scenario !== useDemo.getState().scenario) {
    useCommunity.setState(fresh(), true);
    return;
  }
  const today = new Date();
  const delta = daysBetween(parseDay(state.seedDay), today);
  let next: CommunityState = delta > 0 ? { ...shiftDatesDeep(state, delta), seedDay: dayKey(today) } : state;
  if (next.groups.some((g) => g.joining.length)) {
    next = produce(next, (d) => {
      for (const g of d.groups) [...g.joining].forEach((id) => admit(g, id));
    });
  }
  if (next !== state) useCommunity.setState(next, true);
}
try {
  settle();
} catch {
  // a stored community this build cannot read is replaced by the seed rather than breaking the app
  useCommunity.setState(fresh(), true);
}

export { seedCommunity };

/* ───────────── What the learner is looking at ───────────── */

type Place = { kind: 'group' | 'space'; id: ID };
let viewing: Place | null = null;

/** Set by the group / space screen while it is open: messages that arrive there are read at once. */
export function setViewing(place: Place | null) {
  viewing = place;
}
const isViewing = (kind: Place['kind'], id: ID) => viewing?.kind === kind && viewing.id === id;

/* ───────────── Hub ───────────── */

export function acceptGuidelines() {
  useCommunity.setState({ guidelinesAccepted: true });
}
export function setHubTab(hubTab: HubTab) {
  useCommunity.setState({ hubTab });
}

/** Adds the group with its whole history; the inviter welcomes the learner. */
export function acceptInvitation(id: ID): ID | undefined {
  const me = getDb().learner.firstName;
  let groupId: ID | undefined;
  update((d) => {
    const i = d.invitations.findIndex((x) => x.id === id);
    if (i < 0) return;
    const [invitation] = d.invitations.splice(i, 1);
    const g = invitation.group;
    const at = nowIso();
    g.members.push(ME);
    push(g.messages, { id: uid('cm'), from: ME, body: '', at, system: { type: 'joined', who: ME } });
    push(g.messages, { id: uid('cm'), from: invitation.from, body: line('script.group.welcome', both({ name: me })), at });
    g.unread = 1;
    d.groups = [g, ...d.groups.filter((x) => x.id !== g.id)];
    groupId = g.id;
  });
  return groupId;
}

export function declineInvitation(id: ID): Invitation | undefined {
  const invitation = useCommunity.getState().invitations.find((x) => x.id === id);
  if (invitation) useCommunity.setState((s) => ({ invitations: s.invitations.filter((x) => x.id !== id) }));
  return invitation;
}
/** Undo of a declined invitation. */
export function restoreInvitation(invitation: Invitation) {
  useCommunity.setState((s) => (s.invitations.some((x) => x.id === invitation.id) || s.groups.some((g) => g.id === invitation.group.id) ? s : { invitations: [invitation, ...s.invitations] }));
}

/* ───────────── Groups ───────────── */

const findGroup = (d: CommunityState, id: ID) => d.groups.find((g) => g.id === id);

/**
 * Invited classmates join one after another over the next seconds and the first few say hello.
 * This short sequence is allowed to outlive the screen that started it: every step re-checks that
 * the group still exists and the classmate is still expected.
 */
function runJoinSequence(groupId: ID, memberIds: ID[]) {
  const me = getDb().learner.firstName;
  const offset = hash(groupId) % 4;
  memberIds.forEach((memberId, i) => {
    const joinAt = 1600 + i * 1700;
    window.setTimeout(() => {
      update((d) => {
        const g = findGroup(d, groupId);
        if (g?.joining.includes(memberId)) admit(g, memberId);
      });
    }, joinAt);
    if (i < 3) window.setTimeout(() => deliverToGroup(groupId, { from: memberId, body: groupLine('joined', offset + i, both({ name: me })) }), joinAt + 1100);
  });
}

export function createGroup(input: { name: string; assignmentId?: ID; memberIds: ID[] }): ID {
  const id = uid('grp');
  const at = nowIso();
  const template = input.assignmentId ? ['assignment.s1', 'assignment.s2', 'assignment.s3', 'assignment.s4'] : ['general.s1', 'general.s2', 'general.s3'];
  const group: Group = {
    id,
    name: input.name.trim(),
    assignmentId: input.assignmentId,
    createdBy: ME,
    createdAt: at,
    members: [ME],
    joining: [...input.memberIds],
    messages: [{ id: uid('cm'), from: ME, body: '', at, system: { type: 'created', who: ME } }],
    plan: template.map((key, i) => ({ id: `${id}-p${i + 1}`, text: line(`plan.template.${key}`), done: false })),
    unread: 0,
    muted: false,
    cursor: 0,
  };
  update((d) => void d.groups.unshift(group));
  runJoinSequence(id, input.memberIds);
  return id;
}

export function addMembers(groupId: ID, memberIds: ID[]) {
  const group = useCommunity.getState().groups.find((g) => g.id === groupId);
  if (!group) return;
  const added = memberIds.filter((id) => !group.members.includes(id) && !group.joining.includes(id));
  if (!added.length) return;
  update((d) => void findGroup(d, groupId)?.joining.push(...added));
  runJoinSequence(groupId, added);
}

export function sendGroupMessage(groupId: ID, text: string, attachments: FileRef[] = []) {
  update((d) => {
    const g = findGroup(d, groupId);
    if (!g) return;
    push(g.messages, { id: uid('cm'), from: ME, body: text.trim(), at: nowIso(), attachments: attachments.length ? attachments : undefined });
    g.cursor += 1;
  });
}

/**
 * A classmate's message arrives. It counts as unread unless the learner has the group open;
 * `notify` also files an app notification (used when a reply lands after the learner walked away).
 */
export function deliverToGroup(groupId: ID, message: ScriptedLine & { attachments?: FileRef[] }, opts: { notify?: boolean; advance?: boolean } = {}) {
  const seen = isViewing('group', groupId);
  let delivered: Group | undefined;
  update((d) => {
    const g = findGroup(d, groupId);
    if (!g || !g.members.includes(message.from)) return;
    push(g.messages, { id: uid('cm'), at: nowIso(), ...message });
    if (opts.advance) g.cursor += 1;
    if (!seen) g.unread += 1;
    delivered = g;
  });
  if (!delivered || seen || !opts.notify) return;
  const group = useCommunity.getState().groups.find((g) => g.id === groupId);
  if (!group || group.muted) return;
  const db = getDb();
  const sender = db.classmates.find((c) => c.id === message.from)?.name;
  if (!sender) return;
  mutate((d) => void addNotification(d, { type: 'system', title: line('notify.title', both({ name: sender, group: group.name })), body: message.body, link: `/community/groups/${groupId}` }), { sync: false });
}

export function markGroupRead(groupId: ID) {
  if (useCommunity.getState().groups.find((g) => g.id === groupId)?.unread) {
    update((d) => {
      const g = findGroup(d, groupId);
      if (g) g.unread = 0;
    });
  }
  const link = `/community/groups/${groupId}`;
  if (getDb().notifications.some((n) => n.link === link && !n.read)) {
    mutate((d) => void d.notifications.filter((n) => n.link === link).forEach((n) => (n.read = true)), { sync: false });
  }
}

export function renameGroup(groupId: ID, name: string) {
  const next = name.trim();
  update((d) => {
    const g = findGroup(d, groupId);
    if (!g || !next) return;
    g.name = next;
    push(g.messages, { id: uid('cm'), from: ME, body: '', at: nowIso(), system: { type: 'renamed', who: ME, name: next } });
  });
}
export function setGroupMuted(groupId: ID, muted: boolean) {
  update((d) => {
    const g = findGroup(d, groupId);
    if (g) g.muted = muted;
  });
}
export function reportGroup(groupId: ID, _reason: ReportReason) {
  update((d) => {
    const g = findGroup(d, groupId);
    if (g) g.reported = true;
  });
}
export function leaveGroup(groupId: ID) {
  useCommunity.setState((s) => ({ groups: s.groups.filter((g) => g.id !== groupId) }));
}

/* ───────────── Group plan ───────────── */

const findStep = (d: CommunityState, groupId: ID, stepId: ID) => findGroup(d, groupId)?.plan.find((s) => s.id === stepId);

export function toggleStep(groupId: ID, stepId: ID) {
  update((d) => {
    const step = findStep(d, groupId, stepId);
    if (!step) return;
    step.done = !step.done;
    step.doneBy = step.done ? ME : undefined;
  });
}
/** A classmate ticks the step they took and tells the group. */
export function completeStepAsMate(groupId: ID, stepId: ID) {
  const step = useCommunity.getState().groups.find((g) => g.id === groupId)?.plan.find((s) => s.id === stepId);
  const mate = step?.assignee;
  if (!step || step.done || !mate || mate === ME) return;
  update((d) => {
    const s = findStep(d, groupId, stepId);
    if (!s) return;
    s.done = true;
    s.doneBy = mate;
  });
  deliverToGroup(groupId, { from: mate, body: line('script.group.stepDone', both({ step: step.text })) });
}
export function addStep(groupId: ID, text: string) {
  const value = text.trim();
  if (!value) return;
  update((d) => void findGroup(d, groupId)?.plan.push({ id: uid('st'), text: value, done: false }));
}
export function removeStep(groupId: ID, stepId: ID): { step: PlanStep; index: number } | undefined {
  const plan = useCommunity.getState().groups.find((g) => g.id === groupId)?.plan ?? [];
  const index = plan.findIndex((s) => s.id === stepId);
  if (index < 0) return undefined;
  const step = plan[index];
  update((d) => {
    const g = findGroup(d, groupId);
    if (g) g.plan = g.plan.filter((s) => s.id !== stepId);
  });
  return { step, index };
}
export function restoreStep(groupId: ID, step: PlanStep, index: number) {
  update((d) => {
    const g = findGroup(d, groupId);
    if (g && !g.plan.some((s) => s.id === step.id)) g.plan.splice(Math.min(index, g.plan.length), 0, step);
  });
}
export function assignStep(groupId: ID, stepId: ID, assignee: ID | undefined) {
  update((d) => {
    const step = findStep(d, groupId, stepId);
    if (step) step.assignee = assignee;
  });
}

/* ───────────── Open spaces ───────────── */

const findSpace = (d: CommunityState, id: ID) => d.spaces.find((s) => s.id === id);
const findMessage = (d: CommunityState, spaceId: ID, messageId: ID) => findSpace(d, spaceId)?.messages.find((m) => m.id === messageId);

export function joinSpace(spaceId: ID) {
  update((d) => {
    const s = findSpace(d, spaceId);
    if (!s || s.joined) return;
    s.joined = true;
    s.members += 1;
    s.unread = 0;
  });
}
export function leaveSpace(spaceId: ID) {
  update((d) => {
    const s = findSpace(d, spaceId);
    if (!s || !s.joined || !s.canLeave) return;
    s.joined = false;
    s.members -= 1;
    s.unread = 0;
  });
}
export function markSpaceRead(spaceId: ID) {
  if (!useCommunity.getState().spaces.find((s) => s.id === spaceId)?.unread) return;
  update((d) => {
    const s = findSpace(d, spaceId);
    if (s) s.unread = 0;
  });
}

export function sendSpaceMessage(spaceId: ID, text: string, replyTo?: { from: ID; body: Txt }): ID {
  const id = uid('cm');
  update((d) => {
    const s = findSpace(d, spaceId);
    if (s?.joined) push(s.messages, { id, from: ME, body: text.trim(), at: nowIso(), replyTo });
  });
  return id;
}

/** A message from someone else lands in a space; unread only when the learner is a member and is elsewhere. */
export function deliverToSpace(spaceId: ID, message: ScriptedLine) {
  const seen = isViewing('space', spaceId);
  update((d) => {
    const s = findSpace(d, spaceId);
    if (!s) return;
    push(s.messages, { id: uid('cm'), at: nowIso(), ...message });
    if (s.joined && !seen) s.unread += 1;
  });
}

/** The space's own conversation moves on by one line. */
export function deliverSpaceAmbient(spaceId: ID) {
  const space = useCommunity.getState().spaces.find((s) => s.id === spaceId);
  if (!space) return;
  const next = nextSpaceLine(space.key, space.cursor);
  update((d) => {
    const s = findSpace(d, spaceId);
    if (s) s.cursor += 1;
  });
  deliverToSpace(spaceId, next);
}

export function toggleLike(spaceId: ID, messageId: ID) {
  update((d) => {
    const m = findMessage(d, spaceId, messageId);
    if (!m) return;
    m.liked = !m.liked;
    m.likes = Math.max(0, (m.likes ?? 0) + (m.liked ? 1 : -1));
  });
}
export function addLikes(spaceId: ID, messageId: ID, count: number) {
  update((d) => {
    const m = findMessage(d, spaceId, messageId);
    if (m) m.likes = (m.likes ?? 0) + count;
  });
}
export function reportMessage(spaceId: ID, messageId: ID, _reason: ReportReason) {
  update((d) => {
    const m = findMessage(d, spaceId, messageId);
    if (m) m.reported = true;
  });
}
export function deleteOwnMessage(spaceId: ID, messageId: ID) {
  update((d) => {
    const s = findSpace(d, spaceId);
    if (s) s.messages = s.messages.filter((m) => m.id !== messageId || m.from !== ME);
  });
}

/**
 * While the hub is open the community keeps talking: one message lands in a joined space — or, every
 * third time, in one of the learner's groups — and its unread count rises in front of the learner.
 */
export function deliverHubAmbient(tick: number) {
  const state = useCommunity.getState();
  const groups = state.groups.filter((g) => g.members.length > 1);
  const spaces = state.spaces.filter((s) => s.joined);
  if (tick % 3 === 2 && groups.length) {
    const g = groups[Math.floor(tick / 3) % groups.length];
    const mates = g.members.filter((m) => m !== ME);
    deliverToGroup(g.id, { from: mates[g.cursor % mates.length], body: groupLine('ambient', g.cursor) }, { advance: true });
  } else if (spaces.length) {
    deliverSpaceAmbient(spaces[tick % spaces.length].id);
  }
}

/* ───────────── Selectors ───────────── */

export const lastMessage = (messages: ChatMessage[]): ChatMessage | undefined => messages[messages.length - 1];

const totalUnread = (s: CommunityState) => s.groups.reduce((n, g) => n + g.unread, 0) + s.spaces.reduce((n, sp) => n + (sp.joined ? sp.unread : 0), 0);

export const useGroup = (id: ID): Group | undefined => useCommunity((s) => s.groups.find((g) => g.id === id));
export const useSpace = (id: ID): Space | undefined => useCommunity((s) => s.spaces.find((sp) => sp.id === id));

/* ───────────── Contract used by the rest of the app (app bar badge, Home, assignment screen) ───────────── */

export interface CommunitySummary {
  groups: number;
  unread: number;
  invitations: number;
}
export interface AssignmentGroupRef {
  id: ID;
  name: string;
  unread: number;
  memberCount: number;
}

/** Total unread across the learner's groups and the spaces they joined. */
export function useCommunityUnread(): number {
  return useCommunity(totalUnread);
}

export function useCommunitySummary(): CommunitySummary {
  const groups = useCommunity((s) => s.groups.length);
  const unread = useCommunity(totalUnread);
  const invitations = useCommunity((s) => s.invitations.length);
  return useMemo(() => ({ groups, unread, invitations }), [groups, unread, invitations]);
}

/** The learner's group linked to an assignment (the most recent one when there are several). */
export function useGroupForAssignment(assignmentId: ID): AssignmentGroupRef | undefined {
  const group = useCommunity((s) => s.groups.find((g) => g.assignmentId === assignmentId));
  const lang = useLang();
  return useMemo(() => (group ? { id: group.id, name: pickL(group.name, lang), unread: group.unread, memberCount: group.members.length } : undefined), [group, lang]);
}
