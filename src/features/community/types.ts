import type { Day, FileRef, ID, ISO, LText, ScenarioId, Txt } from '@/data/types';

/** The learner inside a member list or as a message author. Classmates and teachers use their own ids. */
export const ME: ID = 'me';

/** A line the group itself "says": rendered from i18n at display time, so it follows the UI language. */
export type SystemEvent =
  | { type: 'created'; who: ID }
  | { type: 'joined'; who: ID }
  | { type: 'left'; who: ID }
  | { type: 'renamed'; who: ID; name: Txt };

export interface ChatMessage {
  id: ID;
  /** ME, a classmate id (cm-…) or a teacher id (t-…). */
  from: ID;
  /** Seeded and scripted lines are bilingual; what the learner writes is a plain string. */
  body: Txt;
  at: ISO;
  attachments?: FileRef[];
  system?: SystemEvent;
  /** The message this one answers (quoted above the text). */
  replyTo?: { from: ID; body: Txt };
  likes?: number;
  /** Liked by the learner. */
  liked?: boolean;
  /** Reported by the learner — only the learner sees the mark. */
  reported?: boolean;
}

export interface PlanStep {
  id: ID;
  text: Txt;
  done: boolean;
  assignee?: ID;
  doneBy?: ID;
}

export interface Group {
  id: ID;
  name: Txt;
  /** The assignment the group works on; absent for general study. */
  assignmentId?: ID;
  createdBy: ID;
  createdAt: ISO;
  members: ID[];
  /** Invited classmates who have not joined yet (they join a few seconds after being added). */
  joining: ID[];
  messages: ChatMessage[];
  plan: PlanStep[];
  unread: number;
  muted: boolean;
  reported?: boolean;
  /** Advances with every scripted line so replies vary and never repeat back to back. */
  cursor: number;
}

export interface Invitation {
  id: ID;
  from: ID;
  at: ISO;
  /** The group as it is today, without the learner; accepting adds it with this history. */
  group: Group;
}

export type SpaceKey = 'class' | 'school' | 'math' | 'physics' | 'chemistry' | 'exam' | 'lang';

export interface Space {
  id: ID;
  key: SpaceKey;
  name: LText;
  about: LText;
  members: number;
  /** Teacher ids. */
  moderators: ID[];
  joined: boolean;
  /** Class and school spaces include every student; only subject spaces can be left. */
  canLeave: boolean;
  messages: ChatMessage[];
  unread: number;
  cursor: number;
}

export type HubTab = 'groups' | 'spaces';

export interface CommunityState {
  scenario: ScenarioId;
  /** Day the dates were last anchored to; older stores are shifted forward on load. */
  seedDay: Day;
  guidelinesAccepted: boolean;
  hubTab: HubTab;
  groups: Group[];
  invitations: Invitation[];
  spaces: Space[];
}

export type ReportReason = 'disrespect' | 'answers' | 'spam' | 'privacy' | 'other';
export const REPORT_REASONS: ReportReason[] = ['disrespect', 'answers', 'spam', 'privacy', 'other'];
