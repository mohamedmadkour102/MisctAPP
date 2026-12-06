/**
 * Authoring shapes for the static mock content.
 * Seeds carry no absolute dates: every time is relative to "now" (see Rel), so the demo always has
 * something live, something due soon and something already graded, whenever it is opened.
 */
import type {
  Assessment,
  Assignment,
  Certificate,
  Chapter,
  Classmate,
  Course,
  Device,
  EnrollmentState,
  Exercise,
  FaqItem,
  Feedback,
  FileRef,
  HandsOn,
  ID,
  LText,
  Lesson,
  LiveSession,
  AppNotification,
  SchoolEvent,
  ShareTarget,
  Teacher,
  ThreadMessage,
  TicketCategory,
  Txt,
} from '../types';

/**
 * A moment relative to now: now + d days + h hours + min minutes.
 * If `t` ('HH:MM', 24h) is given, the clock time on the resulting day is forced to it.
 * Negative values are in the past: { d: -3, t: '10:00' } = three days ago at 10:00.
 */
export interface Rel {
  d?: number;
  h?: number;
  min?: number;
  t?: string;
}

export type LessonSeed = Pick<Lesson, 'id' | 'title' | 'kind' | 'durationSec' | 'summary' | 'points'> & {
  interactiveKey?: string;
  xp?: number; // default 20
};

export type ChapterSeed = Omit<Chapter, 'lessonIds'> & { lessons: LessonSeed[] };

export type CourseSeed = Omit<
  Course,
  'chapters' | 'enrollment' | 'assigned' | 'enrolledAt' | 'completedAt' | 'requestedAt' | 'lastLessonId' | 'handsOn'
> & {
  chapters: ChapterSeed[];
  handsOn?: Omit<HandsOn, 'doneStepIds'>;
};

export type AssessmentSeed = Omit<Assessment, 'dueAt' | 'scheduledAt'>;
export type ExerciseSeed = Exercise;
export type AssignmentSeed = Omit<Assignment, 'assignedAt' | 'dueAt' | 'submissions' | 'grade'>;

export type SessionSeed = Omit<LiveSession, 'startsAt' | 'relMin' | 'attendance' | 'recording'> & {
  /** Use { min: … } for today's live / about-to-start sessions, { d, t } for the rest. */
  starts: Rel;
  attendance?: { status: 'present' | 'partial' | 'absent'; minutes: number };
  recording?: { durationSec: number; positionSec?: number; watched?: boolean };
};

export type EventSeed = Omit<SchoolEvent, 'startsAt' | 'endsAt'> & { starts: Rel; ends: Rel };

export type FeedbackSeed = Omit<Feedback, 'at'> & { at: Rel };
export type NotificationSeed = Omit<AppNotification, 'at'> & { at: Rel };

export interface NoteSeed {
  id: ID;
  courseId?: ID;
  lessonId?: ID;
  atSec?: number;
  body: LText;
  important: boolean;
  at: Rel;
  sharedWith?: ShareTarget[];
}
export interface SharedNoteSeed {
  id: ID;
  from: { name: LText; role: 'teacher' | 'classmate' };
  courseId?: ID;
  lessonId?: ID;
  body: LText;
  at: Rel;
}
export interface BookmarkSeed {
  id: ID;
  lessonId: ID;
  at: Rel;
}
export interface ThreadSeed {
  id: ID;
  teacherId: ID;
  courseId?: ID;
  subject: LText;
  unread: number;
  messages: (Omit<ThreadMessage, 'at' | 'body'> & { body: LText; at: Rel })[];
}
export interface TicketSeed {
  id: ID;
  number: string;
  subject: LText;
  category: TicketCategory;
  status: 'open' | 'answered' | 'closed';
  created: Rel;
  messages: { id: ID; from: 'me' | 'support'; body: LText; at: Rel; attachments?: FileRef[] }[];
}
export type DeviceSeed = Omit<Device, 'lastActiveAt'> & { lastActive: Rel };
export type CertificateSeed = Pick<Certificate, 'id' | 'kind' | 'courseId' | 'title' | 'description'> & {
  /** Only for kind = 'achievement'; course certificates derive their requirements from the course. */
  requirements?: { id: ID; label: LText }[];
};

/** How far the *active* demo learner has got. Other scenarios are derived from this by the builder. */
export interface ProgressSeed {
  enrollment: Record<ID, { state: EnrollmentState; assigned: boolean; enrolled?: Rel; requested?: Rel }>;
  /** Lessons not listed are notStarted. */
  lessons: { id: ID; status: 'completed' | 'inProgress'; at: Rel; positionSec?: number }[];
  /**
   * Submitted attempts. The builder answers every question correctly except `wrongQuestionIds`
   * and computes the score with the same scoring function the app uses.
   */
  attempts: { id: ID; kind: 'assessment' | 'exercise'; refId: ID; at: Rel; durationMin: number; wrongQuestionIds: ID[] }[];
  assignments: {
    id: ID;
    assigned: Rel;
    due: Rel;
    submission?: { at: Rel; text?: string; files?: FileRef[]; link?: string; late?: boolean };
    grade?: { score: number; at: Rel; feedbackId?: ID };
  }[];
  assessmentDates: { id: ID; due?: Rel; scheduled?: Rel }[];
  handsOnDone: Record<ID, ID[]>;
  downloads: { lessonId: ID; at: Rel }[];
}

export interface ContentBundle {
  teachers: Teacher[];
  classmates: Classmate[];
  courses: CourseSeed[];
  assessments: AssessmentSeed[];
  exercises: ExerciseSeed[];
  assignments: AssignmentSeed[];
  sessions: SessionSeed[];
  events: EventSeed[];
  feedback: FeedbackSeed[];
  notifications: NotificationSeed[];
  notes: NoteSeed[];
  sharedNotes: SharedNoteSeed[];
  bookmarks: BookmarkSeed[];
  threads: ThreadSeed[];
  tickets: TicketSeed[];
  devices: DeviceSeed[];
  certificates: CertificateSeed[];
  faq: FaqItem[];
  progress: ProgressSeed;
}

export type { Txt };
