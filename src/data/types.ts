/**
 * Domain model of the learner prototype.
 *
 * Shapes follow the learner Screen DTOs in the backend (src/Misct.Application.Abstractions/DTOs/Learner)
 * where one exists, and extend them where the blueprint lists a backend gap (G1–G10), e.g. grade,
 * teacher feedback, file submissions and attendance.
 */

export type ID = string;
export type ISO = string; // ISO-8601 date-time
export type Day = string; // YYYY-MM-DD
export type Lang = 'en' | 'ar';

/** Bilingual seeded content. */
export interface LText {
  en: string;
  ar: string;
}
/** Seeded (bilingual) or learner-written (single language) text. */
export type Txt = LText | string;

export type SubjectKey = 'math' | 'physics' | 'chemistry' | 'biology' | 'english' | 'arabic' | 'cs' | 'general';
export type CategoryKey = 'math' | 'science' | 'languages' | 'technology' | 'skills' | 'university';
export type Tone = 'navy' | 'cyan' | 'orange' | 'slate' | 'green';

/* ───────────── People ───────────── */

export interface Teacher {
  id: ID;
  name: LText;
  title: LText;
  subject: SubjectKey;
  tone: Tone;
}

export type AvatarRef = { kind: 'initials' } | { kind: 'preset'; preset: string } | { kind: 'upload'; dataUrl: string };

export interface Learner {
  id: ID;
  studentId: string;
  name: LText;
  firstName: LText;
  email: string;
  phone: string;
  dateOfBirth: Day;
  avatar: AvatarRef;
  bio: string;
  school: LText;
  campus: LText;
  grade: LText;
  gradeLevel: number;
  section: LText;
  track: LText;
  cohort: LText;
  academicYear: string;
  homeroomTeacherId: ID;
  enrolledAt: ISO;
  guardian: { name: LText; relation: LText; phone: string; email: string; linked: boolean };
  /** Derived by the store from xpEvents — never set directly. */
  xp: number;
  streakDays: number;
}

export interface Classmate {
  id: ID;
  name: LText;
  tone: Tone;
  xpAll: number;
  xpMonth: number;
  xpWeek: number;
}

/* ───────────── Courses & lessons ───────────── */

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
/** enrolled = in "My courses"; available = self-enrol; requestable = needs approval; pending = request sent. */
export type EnrollmentState = 'enrolled' | 'available' | 'requestable' | 'pending';

export interface Chapter {
  id: ID;
  title: LText;
  lessonIds: ID[];
  /** Passing this assessment unlocks the next chapter. */
  assessmentId?: ID;
}

export interface HandsOnStep {
  id: ID;
  text: LText;
}
export interface HandsOn {
  title: LText;
  description: LText;
  estimatedMin: number;
  steps: HandsOnStep[];
  doneStepIds: ID[];
}

export interface Course {
  id: ID;
  code: string;
  title: LText;
  subject: SubjectKey;
  category: CategoryKey;
  level: CourseLevel;
  description: LText;
  objectives: LText[];
  teacherId: ID;
  chapters: Chapter[];
  estimatedHours: number;
  learnersCount: number;
  featured?: boolean;
  enrollment: EnrollmentState;
  /** Assigned by the school (true) or picked by the learner from the catalogue (false). */
  assigned: boolean;
  enrolledAt?: ISO;
  completedAt?: ISO;
  requestedAt?: ISO;
  lastLessonId?: ID;
  handsOn?: HandsOn;
  certificateId?: ID;
}

export type LessonKind = 'video' | 'interactive' | 'reading';
export type LessonStatus = 'notStarted' | 'inProgress' | 'completed';

export interface Lesson {
  id: ID;
  courseId: ID;
  chapterId: ID;
  /** 1-based position inside the course. */
  order: number;
  title: LText;
  kind: LessonKind;
  durationSec: number;
  summary: LText;
  /** Key points — the player turns each one into a narrated slide and a transcript line. */
  points: LText[];
  /** For kind = interactive: which diagram the player renders (owned by the lesson feature). */
  interactiveKey?: string;
  xp: number;
  downloadSizeMb: number;
  status: LessonStatus;
  positionSec: number;
  completedAt?: ISO;
}

/* ───────────── Assessments, exercises, attempts ───────────── */

export type QuestionType = 'mcq' | 'multi' | 'tf' | 'short' | 'matching';

export interface QOption {
  id: ID;
  text: LText;
}
export interface MatchPair {
  id: ID;
  left: LText;
  right: LText;
}
export interface Question {
  id: ID;
  type: QuestionType;
  stem: LText;
  points: number;
  /** mcq / multi / tf. For tf the option ids are 'true' and 'false'. */
  options?: QOption[];
  correctOptionIds?: ID[];
  /** short: accepted answers, compared case-insensitively after trimming (include EN and AR forms). */
  acceptedAnswers?: string[];
  /** matching: the correct pairing; the runner shuffles the right-hand side. */
  pairs?: MatchPair[];
  explanation: LText;
  hint?: LText;
  /** Chapter (unit) the question belongs to — set on mock-exam questions for the per-unit breakdown. */
  unitId?: ID;
}

export interface Assessment {
  id: ID;
  courseId: ID;
  chapterId?: ID;
  title: LText;
  /** mock = a full practice exam built from the course question bank; it never counts toward grades. */
  kind: 'quiz' | 'test' | 'exam' | 'mock';
  description: LText;
  instructions: LText[];
  timeLimitSec: number;
  passPercent: number;
  maxAttempts: number;
  xp: number;
  questions: Question[];
  dueAt?: ISO;
  /** A fixed sitting time (shows in the calendar as an assessment date). */
  scheduledAt?: ISO;
}

export interface Exercise {
  id: ID;
  courseId: ID;
  title: LText;
  description: LText;
  difficulty: CourseLevel;
  estimatedMin: number;
  /** When set, the learner may switch on an optional countdown. */
  optionalTimerSec?: number;
  xp: number;
  questions: Question[];
}

export interface Answer {
  optionIds?: ID[];
  text?: string;
  /** matching: pair id (left) → pair id whose right-hand side was chosen. */
  pairs?: Record<ID, ID>;
}

export interface Attempt {
  id: ID;
  kind: 'assessment' | 'exercise';
  refId: ID;
  status: 'inProgress' | 'submitted';
  startedAt: ISO;
  expiresAt?: ISO;
  submittedAt?: ISO;
  answers: Record<ID, Answer>;
  flagged: ID[];
  currentIndex: number;
  autoSubmitted?: boolean;
  scorePercent?: number;
  correctCount?: number;
  totalCount?: number;
  earnedPoints?: number;
  totalPoints?: number;
  passed?: boolean;
  xpEarned?: number;
  /** Per-question correctness, filled on submit. */
  results?: Record<ID, boolean>;
}

/* ───────────── Assignments ───────────── */

export type SubmissionType = 'text' | 'file' | 'link';
export type FileKind = 'pdf' | 'doc' | 'image' | 'sheet' | 'slides' | 'zip' | 'other';
export interface FileRef {
  name: string;
  sizeKb: number;
  kind: FileKind;
}
export interface Submission {
  id: ID;
  at: ISO;
  text?: string;
  files: FileRef[];
  link?: string;
  late: boolean;
}
export interface Assignment {
  id: ID;
  courseId: ID;
  title: LText;
  description: LText;
  instructions: LText[];
  resources: FileRef[];
  submissionTypes: SubmissionType[];
  maxScore: number;
  xp: number;
  assignedAt: ISO;
  dueAt: ISO;
  allowResubmit: boolean;
  /** Oldest first; the last entry is the current submission. */
  submissions: Submission[];
  grade?: { score: number; gradedAt: ISO; feedbackId?: ID };
}
/** Derived with assignmentStatus(): graded > submitted > overdue > pending. */
export type AssignmentStatus = 'pending' | 'submitted' | 'graded' | 'overdue';

/* ───────────── Teacher feedback & conversations ───────────── */

export type RefType = 'assignment' | 'assessment' | 'attempt' | 'session' | 'lesson' | 'course';
export interface EntityRef {
  type: RefType;
  id: ID;
}
export interface Feedback {
  id: ID;
  teacherId: ID;
  courseId?: ID;
  ref?: EntityRef;
  kind: 'grade' | 'praise' | 'improve' | 'note' | 'attendance';
  title: LText;
  body: LText;
  at: ISO;
  read: boolean;
  score?: { value: number; max: number };
  /** Conversation in which the learner can reply to this feedback. */
  threadId?: ID;
}

export interface ThreadMessage {
  id: ID;
  from: 'me' | 'teacher';
  body: Txt;
  at: ISO;
  attachments?: FileRef[];
}
export interface Thread {
  id: ID;
  teacherId: ID;
  courseId?: ID;
  subject: Txt;
  messages: ThreadMessage[];
  unread: number;
}

/* ───────────── Live sessions, calendar ───────────── */

export type SessionStatus = 'upcoming' | 'live' | 'ended' | 'missed';
export type MeetingTool = 'zoom' | 'meet' | 'teams';
export interface LiveSession {
  id: ID;
  courseId: ID;
  teacherId: ID;
  title: LText;
  description: LText;
  agenda: LText[];
  tool: MeetingTool;
  startsAt: ISO;
  durationMin: number;
  status: SessionStatus;
  /** Minutes from "now" for sessions that must stay close to the present on every visit. */
  relMin?: number;
  participantsCount: number;
  attendance?: { status: 'present' | 'partial' | 'absent'; minutes: number; joinedAt?: ISO };
  recording?: { durationSec: number; positionSec: number; watched: boolean };
}

export interface SchoolEvent {
  id: ID;
  title: LText;
  description: LText;
  kind: 'event' | 'holiday' | 'exam';
  startsAt: ISO;
  endsAt: ISO;
  allDay: boolean;
  location?: LText;
}

export type CalendarKind = 'live' | 'missed' | 'assignment' | 'assessment' | 'school' | 'holiday' | 'exam' | 'life';
/** Derived by selectCalendar() from sessions, assignments, assessments and school events. */
export interface CalendarItem {
  id: ID;
  kind: CalendarKind;
  /** 'lifestyle' items come from the Lifestyle sections (training, trips, meals…), not from the database. */
  source: { type: 'session' | 'assignment' | 'assessment' | 'school' | 'lifestyle'; id: ID };
  title: LText;
  subtitle?: LText;
  startsAt: ISO;
  endsAt: ISO;
  allDay: boolean;
  courseId?: ID;
  /** In-app route for the "open" action. */
  link?: string;
  canJoin?: boolean;
  done?: boolean;
}

/* ───────────── Notifications, activity, XP ───────────── */

export type NotificationType = 'teacher' | 'live' | 'deadline' | 'grade' | 'certificate' | 'achievement' | 'course' | 'system';
export interface AppNotification {
  id: ID;
  type: NotificationType;
  title: LText;
  body: LText;
  at: ISO;
  read: boolean;
  /** In-app route (the mobile app maps the backend actionUrl to this). */
  link: string;
  teacherId?: ID;
}

export type ActivityType =
  | 'lessonCompleted'
  | 'courseCompleted'
  | 'assessmentPassed'
  | 'assessmentFailed'
  | 'exerciseCompleted'
  | 'assignmentSubmitted'
  | 'assignmentGraded'
  | 'sessionAttended'
  | 'certificateEarned'
  | 'courseEnrolled'
  | 'download'
  | 'nationalExam';
export interface Activity {
  id: ID;
  type: ActivityType;
  at: ISO;
  title: LText;
  subtitle?: LText;
  xp?: number;
  link?: string;
}

export type XpReason = 'lesson' | 'assessment' | 'exercise' | 'assignment' | 'attendance' | 'certificate' | 'course' | 'national' | 'streak';
export interface XpEvent {
  id: ID;
  at: ISO;
  amount: number;
  reason: XpReason;
  label: LText;
  link?: string;
}

export interface LearningDay {
  date: Day;
  minutes: number;
}

/* ───────────── Certificates ───────────── */

export type CertificateStatus = 'earned' | 'inProgress' | 'locked';
export interface CertificateRequirement {
  id: ID;
  label: LText;
  done: boolean;
}
export interface Certificate {
  id: ID;
  kind: 'course' | 'achievement';
  courseId?: ID;
  title: LText;
  description: LText;
  /** status, progressPercent and requirements[].done are re-derived by the store after every change. */
  status: CertificateStatus;
  progressPercent: number;
  requirements: CertificateRequirement[];
  issuedAt?: ISO;
  number?: string;
  verifyCode?: string;
}

/* ───────────── Notes, bookmarks, downloads ───────────── */

export interface ShareTarget {
  id: ID;
  name: LText;
  role: 'teacher' | 'classmate';
}
export interface Note {
  id: ID;
  courseId?: ID;
  lessonId?: ID;
  /** Position in the lesson the note was taken at. */
  atSec?: number;
  body: Txt;
  important: boolean;
  createdAt: ISO;
  updatedAt: ISO;
  sharedWith: ShareTarget[];
}
export interface SharedNote {
  id: ID;
  from: { name: LText; role: 'teacher' | 'classmate' };
  courseId?: ID;
  lessonId?: ID;
  body: Txt;
  at: ISO;
}
export interface Bookmark {
  id: ID;
  lessonId: ID;
  courseId: ID;
  createdAt: ISO;
}
export interface Download {
  id: ID;
  lessonId: ID;
  sizeMb: number;
  at: ISO;
}

/* ───────────── Account: security, support ───────────── */

export interface Device {
  id: ID;
  name: string;
  platform: 'ios' | 'android' | 'web' | 'tablet';
  client: string;
  location: LText;
  lastActiveAt: ISO;
  current: boolean;
}
export interface TicketMessage {
  id: ID;
  from: 'me' | 'support';
  body: Txt;
  at: ISO;
  attachments?: FileRef[];
}
export type TicketCategory = 'account' | 'courses' | 'live' | 'assessments' | 'technical' | 'other';
export interface Ticket {
  id: ID;
  number: string;
  subject: Txt;
  category: TicketCategory;
  status: 'open' | 'answered' | 'closed';
  createdAt: ISO;
  updatedAt: ISO;
  messages: TicketMessage[];
}
export interface FaqItem {
  id: ID;
  category: TicketCategory;
  q: LText;
  a: LText;
}

export interface YaraMessage {
  id: ID;
  role: 'user' | 'yara';
  text: string;
  at: ISO;
  suggestions?: string[];
}

/* ───────────── Database root ───────────── */

export type ScenarioId = 'active' | 'new' | 'high' | 'overdue' | 'exam' | 'completed';

export interface Db {
  meta: { version: number; scenario: ScenarioId; seededAt: ISO; anchorDay: Day };
  learner: Learner;
  teachers: Record<ID, Teacher>;
  classmates: Classmate[];
  courses: Record<ID, Course>;
  courseOrder: ID[];
  lessons: Record<ID, Lesson>;
  assessments: Record<ID, Assessment>;
  exercises: Record<ID, Exercise>;
  attempts: Record<ID, Attempt>;
  assignments: Record<ID, Assignment>;
  sessions: Record<ID, LiveSession>;
  events: SchoolEvent[];
  feedback: Feedback[];
  threads: Thread[];
  notifications: AppNotification[];
  certificates: Record<ID, Certificate>;
  notes: Note[];
  sharedNotes: SharedNote[];
  bookmarks: Bookmark[];
  downloads: Download[];
  learningLog: LearningDay[];
  xpEvents: XpEvent[];
  activities: Activity[];
  devices: Device[];
  tickets: Ticket[];
  faq: FaqItem[];
  /** YARA conversations keyed by context: 'global' or `lesson:<id>`. */
  yara: Record<string, YaraMessage[]>;
  security: { twoFactorEnabled: boolean; passwordChangedAt: ISO };
}
