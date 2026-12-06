/**
 * Domain model of the National Examinations module. It mirrors the shape of the learner endpoints
 * under /learner/national-exams (profile, exams, attempts with per-question autosave, result with
 * mastery by chapter and by standard, review, gaps, practice, challenges, references with view
 * tracking, guidance, nudges, threads) but lives entirely in this feature folder.
 */
import type { Day, FileRef, ID, ISO, LText, ScenarioId, SubjectKey, Txt } from '@/data/types';

export type NSubjectId = Extract<SubjectKey, 'math' | 'physics' | 'chemistry' | 'biology' | 'english' | 'arabic'>;
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Track = 'scientific' | 'literary';
export type ExamType = 'diagnostic' | 'mock' | 'chapter';
export type NMode = 'exam' | 'practice' | 'challenge';

/* ───────────── Authored content ───────────── */

export interface NChapter {
  id: ID;
  subjectId: NSubjectId;
  title: LText;
}
export interface NStandard {
  id: ID;
  subjectId: NSubjectId;
  title: LText;
}
export interface NSubject {
  id: NSubjectId;
  teacherId: ID;
  chapters: NChapter[];
  standards: NStandard[];
}

export interface NQuestion {
  id: ID;
  subjectId: NSubjectId;
  chapterId: ID;
  standardId: ID;
  difficulty: Difficulty;
  stem: LText;
  /** Always four options; `answer` is the index of the correct one. */
  options: LText[];
  answer: number;
  hint: LText;
  explanation: LText;
}

export interface NExam {
  id: ID;
  type: ExamType;
  /** Absent for exams that span every subject (the diagnostic test). */
  subjectId?: NSubjectId;
  title: LText;
  description: LText;
  durationMin: number;
  passMark: number;
  maxAttempts: number;
  xp: number;
  questionIds: ID[];
  instructions: LText[];
  tracks: Track[];
}

export interface RefSection {
  heading: LText;
  body?: LText[];
  bullets?: LText[];
}
export interface NReference {
  id: ID;
  subjectId: NSubjectId;
  chapterId: ID;
  title: LText;
  summary: LText;
  minutes: number;
  sections: RefSection[];
  /** Picked by the subject teacher as core revision material. */
  teacherPick?: boolean;
}

export interface NMajor {
  id: ID;
  title: LText;
  college: LText;
  description: LText;
  years: number;
  tracks: Track[];
  keySubjects: { subjectId: NSubjectId; weight: number }[];
  minOverall: number;
  subjectMins: { subjectId: NSubjectId; min: number }[];
}

export interface NNudge {
  id: ID;
  teacherId: ID;
  body: LText;
  actionLabel: LText;
  link: string;
}

/* ───────────── Learner state ───────────── */

export interface MasteryRow {
  id: ID;
  correct: number;
  total: number;
  percent: number;
}

export interface NResult {
  correct: number;
  total: number;
  answered: number;
  percent: number;
  passMark: number;
  passed: boolean;
  /** Per-question correctness (unanswered = false). */
  results: Record<ID, boolean>;
  byChapter: MasteryRow[];
  byStandard: MasteryRow[];
  durationSec: number;
  hintsUsed: number;
  xp: number;
}

export interface NAttempt {
  id: ID;
  mode: NMode;
  /** exam: the exam taken · challenge: the exam whose question pool was used. */
  examId?: ID;
  /** practice: the chapter practised. */
  chapterId?: ID;
  questionIds: ID[];
  status: 'inProgress' | 'submitted';
  startedAt: ISO;
  deadline?: ISO;
  submittedAt?: ISO;
  autoSubmitted?: boolean;
  /** questionId → chosen option index. */
  answers: Record<ID, number>;
  flagged: ID[];
  /** Questions whose hint was revealed. */
  hints: ID[];
  /** Position the learner was on — a refresh resumes here. */
  index: number;
  /** Sequence number of the last autosave, like the backend's clientSeq. */
  clientSeq: number;
  savedAt?: ISO;
  /** Seeded "in progress" attempt that is re-pinned to now until the learner touches it. */
  pinned?: boolean;
  result?: NResult;
}

export interface NProfile {
  grade: number;
  track: Track;
  targetMajorId?: ID;
}

export interface RefProgress {
  /** Furthest point reached, 0–1. */
  progress: number;
  seconds: number;
  views: number;
  read: boolean;
  lastViewedAt?: ISO;
}

export interface NudgeState {
  id: ID;
  at: ISO;
  read: boolean;
}

export interface NMessage {
  id: ID;
  from: 'me' | 'teacher';
  body: Txt;
  at: ISO;
  attachments?: FileRef[];
}
export interface NThread {
  id: ID;
  teacherId: ID;
  subjectId: NSubjectId;
  chapterId?: ID;
  /** The exam question this conversation is about. */
  link?: { attemptId: ID; questionId: ID };
  title: Txt;
  messages: NMessage[];
  unread: number;
  awaitingReply?: boolean;
  createdAt: ISO;
}

export interface NationalState {
  scenario: ScenarioId;
  anchorDay: Day;
  profile: NProfile;
  attempts: Record<ID, NAttempt>;
  refs: Record<ID, RefProgress>;
  nudges: NudgeState[];
  threads: NThread[];
}
