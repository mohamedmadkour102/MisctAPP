import type { Rel } from '@/data/content/seedTypes';
import type { FileRef, ID, ScenarioId } from '@/data/types';
import { dayKey, relIso } from '@/lib/time';
import { line } from './script';
import { ME, type ChatMessage, type CommunityState, type Group, type Invitation, type PlanStep, type Space, type SpaceKey, type SystemEvent } from './types';

/**
 * The community as it stands when a demo scenario starts. Like the rest of the app, no date is
 * absolute: every message is placed relative to "now", so there is always something from this
 * morning and something from last night.
 */

interface Extra {
  /** 1-based position of the message this one quotes. */
  re?: number;
  likes?: number;
  files?: FileRef[];
}
type Row = [from: ID, key: string, at: Rel, extra?: Extra];
type Sys = { sys: SystemEvent; at: Rel };

const isSys = (x: Row | Sys): x is Sys => !Array.isArray(x);

/** Keep a conversation in order even when "3 hours ago" lands before "yesterday 22:10" (small hours). */
function ordered(messages: ChatMessage[]): ChatMessage[] {
  let prev = 0;
  return messages.map((m) => {
    let ms = new Date(m.at).getTime();
    if (ms <= prev) ms = prev + 60_000;
    prev = ms;
    return { ...m, at: new Date(ms).toISOString() };
  });
}

export function seedCommunity(scenario: ScenarioId, now: Date = new Date()): CommunityState {
  const at = (rel: Rel) => relIso(rel, now);

  const conversation = (id: ID, base: string, items: (Row | Sys)[]): ChatMessage[] => {
    const out: ChatMessage[] = [];
    const rows: ChatMessage[] = [];
    items.forEach((item, i) => {
      if (isSys(item)) {
        out.push({ id: `${id}-s${i + 1}`, from: item.sys.who, body: '', at: at(item.at), system: item.sys });
        return;
      }
      const [from, key, when, extra] = item;
      const quoted = extra?.re ? rows[extra.re - 1] : undefined;
      const message: ChatMessage = {
        id: `${id}-m${i + 1}`,
        from,
        body: line(`${base}.${key}`),
        at: at(when),
        attachments: extra?.files,
        likes: extra?.likes,
        replyTo: quoted ? { from: quoted.from, body: quoted.body } : undefined,
      };
      rows.push(message);
      out.push(message);
    });
    return ordered(out);
  };

  /* ───────────── Open spaces ───────────── */

  const space = (key: SpaceKey, o: { members: number; moderators: ID[]; joined?: boolean; unread?: number; rows: Row[] }): Space => ({
    id: `sp-${key}`,
    key,
    name: line(`seed.spaces.${key}.name`),
    about: line(`seed.spaces.${key}.about`),
    members: o.members,
    moderators: o.moderators,
    joined: !!o.joined,
    canLeave: !o.joined,
    messages: conversation(`sp-${key}`, `seed.spaces.${key}`, o.rows),
    unread: o.unread ?? 0,
    cursor: 0,
  });

  const away = scenario === 'overdue';
  const spaces: Space[] = [
    space('class', {
      members: 16,
      moderators: ['t-math'],
      joined: true,
      unread: away ? 4 : 2,
      rows: [
        ['cm-7', 'm1', { d: -1, t: '17:05' }],
        ['cm-2', 'm2', { d: -1, t: '17:12' }, { re: 1 }],
        ['cm-12', 'm3', { d: -1, t: '17:20' }],
        ['cm-5', 'm4', { d: -1, t: '17:26' }, { re: 3, likes: 2 }],
        ['t-math', 'm5', { d: -1, t: '18:40' }, { likes: 9 }],
        ['cm-1', 'm6', { d: -1, t: '18:44' }],
        ['cm-10', 'm7', { h: -3 }],
        ['cm-4', 'm8', { h: -3, min: 10 }, { likes: 1 }],
        ['cm-13', 'm9', { min: -40 }],
      ],
    }),
    space('school', {
      members: 412,
      moderators: ['t-eng', 't-ar', 't-bio'],
      joined: true,
      unread: away ? 3 : 1,
      rows: [
        ['cm-9', 'm1', { d: -2, t: '16:10' }, { likes: 4 }],
        ['cm-15', 'm2', { d: -2, t: '16:25' }],
        ['cm-9', 'm3', { d: -2, t: '16:31' }, { re: 2 }],
        ['t-eng', 'm4', { d: -1, t: '12:05' }, { likes: 23 }],
        ['cm-11', 'm5', { d: -1, t: '12:30' }],
        ['cm-14', 'm6', { d: -1, t: '19:15' }, { likes: 3 }],
        ['cm-3', 'm7', { d: -1, t: '19:22' }, { re: 6, likes: 11 }],
        ['cm-6', 'm8', { h: -5 }, { likes: 14 }],
        ['cm-8', 'm9', { min: -90 }, { likes: 6 }],
      ],
    }),
    space('math', {
      members: 186,
      moderators: ['t-math'],
      rows: [
        ['cm-11', 'm1', { d: -2, t: '18:02' }],
        ['cm-1', 'm2', { d: -2, t: '18:09' }, { re: 1, likes: 7 }],
        ['cm-11', 'm3', { d: -2, t: '18:14' }],
        ['t-math', 'm4', { d: -2, t: '18:30' }, { re: 3, likes: 12 }],
        ['cm-14', 'm5', { d: -1, t: '20:11' }],
        ['cm-2', 'm6', { d: -1, t: '20:17' }, { re: 5, likes: 5 }],
        ['cm-14', 'm7', { d: -1, t: '20:21' }],
        ['cm-13', 'm8', { h: -2 }],
      ],
    }),
    space('physics', {
      members: 143,
      moderators: ['t-phys'],
      rows: [
        ['cm-13', 'm1', { d: -2, t: '17:40' }],
        ['cm-4', 'm2', { d: -2, t: '17:46' }, { re: 1, likes: 4 }],
        ['cm-8', 'm3', { d: -1, t: '16:20' }],
        ['t-phys', 'm4', { d: -1, t: '16:45' }, { re: 3, likes: 10 }],
        ['cm-8', 'm5', { d: -1, t: '16:52' }],
        ['cm-6', 'm6', { h: -4 }, { likes: 8 }],
      ],
    }),
    space('chemistry', {
      members: 121,
      moderators: ['t-chem'],
      rows: [
        ['cm-12', 'm1', { d: -3, t: '19:00' }],
        ['cm-7', 'm2', { d: -3, t: '19:08' }, { re: 1, likes: 6 }],
        ['cm-10', 'm3', { d: -1, t: '18:15' }],
        ['t-chem', 'm4', { d: -1, t: '18:40' }, { re: 3, likes: 9 }],
        ['cm-10', 'm5', { d: -1, t: '18:44' }],
        ['cm-9', 'm6', { h: -6 }, { likes: 5 }],
      ],
    }),
    space('exam', {
      members: 268,
      moderators: ['t-phys', 't-math'],
      rows: [
        ['cm-3', 'm1', { d: -2, t: '20:00' }],
        ['cm-1', 'm2', { d: -2, t: '20:06' }, { re: 1, likes: 13 }],
        ['cm-15', 'm3', { d: -2, t: '20:15' }],
        ['cm-2', 'm4', { d: -2, t: '20:19' }, { re: 3, likes: 8 }],
        ['t-phys', 'm5', { d: -1, t: '13:10' }, { likes: 21 }],
        ['cm-5', 'm6', { d: -1, t: '21:30' }, { likes: 4 }],
        ['cm-12', 'm7', { h: -3 }, { likes: 16 }],
      ],
    }),
    space('lang', {
      members: 97,
      moderators: ['t-eng', 't-ar'],
      rows: [
        ['cm-6', 'm1', { d: -3, t: '17:30' }],
        ['cm-9', 'm2', { d: -3, t: '17:38' }, { re: 1, likes: 5 }],
        ['t-eng', 'm3', { d: -2, t: '11:20' }, { re: 2, likes: 7 }],
        ['cm-13', 'm4', { d: -1, t: '19:40' }],
        ['cm-7', 'm5', { d: -1, t: '19:47' }, { re: 4, likes: 3 }],
        ['cm-10', 'm6', { h: -7 }, { likes: 2 }],
      ],
    }),
  ];

  /* ───────────── Study groups ───────────── */

  const step = (groupId: ID, base: string, n: number, o: { done?: boolean; by?: ID } = {}): PlanStep => ({
    id: `${groupId}-p${n}`,
    text: line(`seed.groups.${base}.p${n}`),
    done: !!o.done,
    assignee: o.by,
    doneBy: o.done ? o.by : undefined,
  });

  const group = (o: { id: ID; base: string; assignmentId: ID; createdBy: ID; created: Rel; members: ID[]; items: (Row | Sys)[]; plan: PlanStep[]; unread?: number }): Group => ({
    id: o.id,
    name: line(`seed.groups.${o.base}.name`),
    assignmentId: o.assignmentId,
    createdBy: o.createdBy,
    createdAt: at(o.created),
    members: o.members,
    joining: [],
    messages: conversation(o.id, `seed.groups.${o.base}`, o.items),
    plan: o.plan,
    unread: o.unread ?? 0,
    muted: false,
    // seeded groups are past the "who takes what" stage, so the first scripted reply is an agreement
    cursor: 1,
  });

  const joined = (who: ID, when: Rel): Sys => ({ sys: { type: 'joined', who }, at: when });
  const notes: FileRef = { name: 'Optimization_Method_Notes.pdf', sizeKb: 184, kind: 'pdf' };

  /** "Optimization Squad" as the active learner knows it: the work is split and his part is still open. */
  const squad = (): Group =>
    group({
      id: 'grp-squad',
      base: 'squad',
      assignmentId: 'asg-math-1',
      createdBy: 'cm-1',
      created: { d: -4, t: '16:00' },
      members: ['cm-1', 'cm-2', 'cm-3', ME],
      items: [
        { sys: { type: 'created', who: 'cm-1' }, at: { d: -4, t: '16:00' } },
        joined('cm-2', { d: -4, t: '16:02' }),
        joined('cm-3', { d: -4, t: '16:04' }),
        joined(ME, { d: -4, t: '16:30' }),
        ['cm-1', 'm1', { d: -3, t: '17:02' }],
        ['cm-2', 'm2', { d: -3, t: '17:06' }],
        [ME, 'm3', { d: -3, t: '17:15' }],
        ['cm-3', 'm4', { d: -3, t: '17:21' }],
        ['cm-1', 'm5', { d: -2, t: '19:30' }, { files: [notes] }],
        ['cm-2', 'm6', { d: -1, t: '20:10' }],
        ['cm-3', 'm7', { h: -3 }],
        ['cm-1', 'm8', { h: -2 }],
        ['cm-2', 'm9', { min: -35 }],
      ],
      plan: [step('grp-squad', 'squad', 1, { done: true, by: 'cm-1' }), step('grp-squad', 'squad', 2, { done: true, by: 'cm-2' }), step('grp-squad', 'squad', 3, { by: ME }), step('grp-squad', 'squad', 4, { by: 'cm-3' })],
      unread: 3,
    });

  /** The same group when the learner has gone quiet: everyone is waiting for his part. */
  const squadWaiting = (): Group =>
    group({
      id: 'grp-squad',
      base: 'squad',
      assignmentId: 'asg-math-1',
      createdBy: 'cm-1',
      created: { d: -5, t: '16:00' },
      members: ['cm-1', 'cm-2', 'cm-3', ME],
      items: [
        { sys: { type: 'created', who: 'cm-1' }, at: { d: -5, t: '16:00' } },
        joined('cm-2', { d: -5, t: '16:02' }),
        joined('cm-3', { d: -5, t: '16:04' }),
        joined(ME, { d: -5, t: '16:30' }),
        ['cm-1', 'm1', { d: -4, t: '17:02' }],
        ['cm-2', 'm2', { d: -4, t: '17:06' }],
        [ME, 'm3', { d: -4, t: '17:15' }],
        ['cm-3', 'm4', { d: -4, t: '17:21' }],
        ['cm-2', 'm6', { d: -2, t: '20:10' }],
        ['cm-1', 'w1', { d: -2, t: '21:00' }],
        ['cm-3', 'w2', { d: -1, t: '16:30' }],
        ['cm-2', 'w3', { d: -1, t: '19:45' }],
        ['cm-1', 'w4', { d: -1, t: '22:10' }],
        ['cm-3', 'w5', { h: -5 }],
        ['cm-2', 'w6', { h: -2 }],
      ],
      plan: [step('grp-squad', 'squad', 1, { done: true, by: 'cm-1' }), step('grp-squad', 'squad', 2, { done: true, by: 'cm-2' }), step('grp-squad', 'squad', 3, { by: ME }), step('grp-squad', 'squad', 4, { by: 'cm-3' })],
      unread: 6,
    });

  /** …and when the learner is the one everybody asks. */
  const squadHelping = (): Group =>
    group({
      id: 'grp-squad',
      base: 'squad',
      assignmentId: 'asg-math-1',
      createdBy: ME,
      created: { d: -5, t: '16:00' },
      members: [ME, 'cm-1', 'cm-2', 'cm-3'],
      items: [
        { sys: { type: 'created', who: ME }, at: { d: -5, t: '16:00' } },
        joined('cm-1', { d: -5, t: '16:02' }),
        joined('cm-2', { d: -5, t: '16:03' }),
        joined('cm-3', { d: -5, t: '16:05' }),
        ['cm-3', 'h1', { d: -2, t: '18:00' }],
        [ME, 'h2', { d: -2, t: '18:08' }],
        ['cm-3', 'h3', { d: -2, t: '18:15' }],
        ['cm-2', 'h4', { d: -1, t: '19:20' }],
        [ME, 'h5', { d: -1, t: '19:31' }],
        [ME, 'h6', { d: -1, t: '19:33' }, { files: [{ name: 'Method_Checklist_Ahmed.pdf', sizeKb: 212, kind: 'pdf' }] }],
        ['cm-1', 'h7', { h: -4 }],
      ],
      plan: [step('grp-squad', 'squad', 1, { done: true, by: ME }), step('grp-squad', 'squad', 2, { done: true, by: 'cm-2' }), step('grp-squad', 'squad', 3, { done: true, by: ME }), step('grp-squad', 'squad', 4, { by: 'cm-3' })],
      unread: 1,
    });

  const lab = (helping: boolean): Group =>
    group({
      id: 'grp-lab',
      base: 'lab',
      assignmentId: 'asg-phys-1',
      createdBy: ME,
      created: { d: helping ? -4 : -2, t: '18:00' },
      members: [ME, 'cm-4', 'cm-5'],
      items: helping
        ? [
            { sys: { type: 'created', who: ME }, at: { d: -4, t: '18:00' } },
            joined('cm-4', { d: -4, t: '18:01' }),
            joined('cm-5', { d: -4, t: '18:03' }),
            ['cm-4', 'm2', { d: -4, t: '18:12' }, { files: [{ name: 'Readings_Table_Maya.xlsx', sizeKb: 32, kind: 'sheet' }] }],
            ['cm-5', 'h1', { d: -1, t: '17:10' }],
            [ME, 'h2', { d: -1, t: '17:18' }],
            ['cm-4', 'h3', { d: -1, t: '17:25' }],
            [ME, 'h4', { d: -1, t: '17:40' }],
            ['cm-4', 'h5', { h: -6 }],
          ]
        : [
            { sys: { type: 'created', who: ME }, at: { d: -2, t: '18:00' } },
            joined('cm-4', { d: -2, t: '18:01' }),
            joined('cm-5', { d: -2, t: '18:02' }),
            joined('cm-11', { d: -2, t: '18:03' }),
            [ME, 'm1', { d: -2, t: '18:05' }],
            ['cm-4', 'm2', { d: -2, t: '18:12' }, { files: [{ name: 'Readings_Table_Maya.xlsx', sizeKb: 32, kind: 'sheet' }] }],
            ['cm-5', 'm3', { d: -2, t: '18:20' }],
            { sys: { type: 'left', who: 'cm-11' }, at: { d: -2, t: '19:10' } },
            [ME, 'm4', { d: -1, t: '17:40' }],
            ['cm-4', 'm5', { d: -1, t: '17:44' }],
          ],
      plan: helping
        ? [step('grp-lab', 'lab', 1, { done: true, by: 'cm-4' }), step('grp-lab', 'lab', 2, { done: true, by: 'cm-5' }), step('grp-lab', 'lab', 3, { done: true, by: ME }), step('grp-lab', 'lab', 4)]
        : [step('grp-lab', 'lab', 1, { done: true, by: 'cm-4' }), step('grp-lab', 'lab', 2, { by: 'cm-5' }), step('grp-lab', 'lab', 3), step('grp-lab', 'lab', 4)],
    });

  const python = (): Group =>
    group({
      id: 'grp-python',
      base: 'python',
      assignmentId: 'asg-cs-1',
      createdBy: ME,
      created: { d: -2, t: '15:30' },
      members: [ME, 'cm-11', 'cm-14', 'cm-15'],
      items: [
        { sys: { type: 'created', who: ME }, at: { d: -2, t: '15:30' } },
        joined('cm-15', { d: -2, t: '15:31' }),
        joined('cm-14', { d: -2, t: '15:33' }),
        joined('cm-11', { d: -2, t: '15:34' }),
        ['cm-15', 'm1', { d: -1, t: '20:05' }],
        [ME, 'm2', { d: -1, t: '20:12' }],
        ['cm-15', 'm3', { d: -1, t: '20:20' }],
        ['cm-14', 'm4', { h: -2 }],
        ['cm-11', 'm5', { min: -90 }],
      ],
      plan: [step('grp-python', 'python', 1, { done: true, by: ME }), step('grp-python', 'python', 2, { done: true, by: 'cm-15' }), step('grp-python', 'python', 3), step('grp-python', 'python', 4)],
      unread: 2,
    });

  /** A chemistry group the learner has been invited to. */
  const chemInvitation = (): Invitation => ({
    id: 'inv-chem',
    from: 'cm-7',
    at: at({ h: -5 }),
    group: group({
      id: 'grp-chem',
      base: 'chem',
      assignmentId: 'asg-chem-1',
      createdBy: 'cm-7',
      created: { d: -1, t: '18:20' },
      members: ['cm-7', 'cm-12', 'cm-10'],
      items: [
        { sys: { type: 'created', who: 'cm-7' }, at: { d: -1, t: '18:20' } },
        joined('cm-12', { d: -1, t: '18:22' }),
        joined('cm-10', { d: -1, t: '18:25' }),
        ['cm-7', 'm1', { d: -1, t: '18:30' }],
        ['cm-12', 'm2', { d: -1, t: '18:41' }],
        ['cm-10', 'm3', { d: -1, t: '18:50' }],
        ['cm-7', 'm4', { h: -5 }],
      ],
      plan: [step('grp-chem', 'chem', 1), step('grp-chem', 'chem', 2, { by: 'cm-12' }), step('grp-chem', 'chem', 3, { by: 'cm-10' }), step('grp-chem', 'chem', 4)],
    }),
  });

  /** A new learner has no group yet — but classmates already want him in theirs. */
  const squadInvitation = (): Invitation => ({
    id: 'inv-squad',
    from: 'cm-1',
    at: at({ h: -2 }),
    group: group({
      id: 'grp-squad',
      base: 'squad',
      assignmentId: 'asg-math-1',
      createdBy: 'cm-1',
      created: { d: -1, t: '16:00' },
      members: ['cm-1', 'cm-2', 'cm-3'],
      items: [
        { sys: { type: 'created', who: 'cm-1' }, at: { d: -1, t: '16:00' } },
        joined('cm-2', { d: -1, t: '16:02' }),
        joined('cm-3', { d: -1, t: '16:04' }),
        ['cm-1', 'm1', { d: -1, t: '17:02' }],
        ['cm-2', 'm2', { d: -1, t: '17:06' }],
        ['cm-3', 'm4', { d: -1, t: '17:21' }],
        ['cm-1', 'm5', { d: -1, t: '19:30' }, { files: [notes] }],
        ['cm-1', 'invited', { h: -2 }],
      ],
      plan: [step('grp-squad', 'squad', 1, { done: true, by: 'cm-1' }), step('grp-squad', 'squad', 2, { by: 'cm-2' }), step('grp-squad', 'squad', 3), step('grp-squad', 'squad', 4, { by: 'cm-3' })],
    }),
  });

  let groups: Group[];
  let invitations: Invitation[];
  switch (scenario) {
    case 'new':
      groups = [];
      invitations = [squadInvitation()];
      break;
    case 'high':
      groups = [python(), squadHelping(), lab(true)];
      invitations = [];
      break;
    case 'overdue':
      groups = [squadWaiting()];
      invitations = [chemInvitation()];
      break;
    default:
      groups = [squad(), lab(false)];
      invitations = [chemInvitation()];
  }

  return { scenario, seedDay: dayKey(now), guidelinesAccepted: false, hubTab: 'groups', groups, invitations, spaces };
}
