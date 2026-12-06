import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Atom,
  BookOpenText,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  Dna,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Lightbulb,
  Lock,
  Paperclip,
  PenLine,
  PlayCircle,
  Presentation,
  Send,
  Sigma,
  Timer,
  Upload,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useFmt, useL, useT } from '@/i18n';
import type { AssessmentStatus, CourseProgress, LeaderRow, TaskItem } from '@/data/derive';
import type { AssignmentStatus, Certificate, Course, Feedback, FileKind, FileRef, LessonStatus, LiveSession, SubjectKey, Teacher } from '@/data/types';
import { Avatar, Badge, Button, ChevronEnd, IconButton, IconTile, ProgressBar, type BadgeTone } from './ui';

/* ───────────── Course artwork (original, generated — no stock images) ───────────── */

const subjectIcon: Record<SubjectKey, LucideIcon> = {
  math: Sigma,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  english: PenLine,
  arabic: BookOpenText,
  cs: Code2,
  general: Lightbulb,
};
export const SubjectIcon = ({ subject, size = 18 }: { subject: SubjectKey; size?: number }) => {
  const Icon = subjectIcon[subject] ?? Lightbulb;
  return <Icon size={size} aria-hidden />;
};

const C = { navy: 'rgb(var(--c-navy))', cyan: 'rgb(var(--c-cyan))', orange: 'rgb(var(--c-orange))', white: '#fff' };
const coverBg: Record<SubjectKey, string> = {
  math: 'bg-navy',
  physics: 'bg-navy',
  chemistry: 'bg-tint-cyan',
  biology: 'bg-tint-green',
  english: 'bg-tint-orange',
  arabic: 'bg-navy',
  cs: 'bg-tint-slate',
  general: 'bg-tint-blue',
};
const onDark: Record<SubjectKey, boolean> = { math: true, physics: true, chemistry: false, biology: false, english: false, arabic: true, cs: false, general: false };

function Motif({ subject }: { subject: SubjectKey }) {
  const line = onDark[subject] ? 'rgb(255 255 255 / 0.14)' : 'rgb(var(--c-navy) / 0.14)';
  const strong = onDark[subject] ? C.cyan : C.navy;
  switch (subject) {
    case 'math':
      return (
        <>
          {[18, 36, 54, 72].map((y) => <line key={y} x1="0" x2="160" y1={y} y2={y} stroke={line} />)}
          {[32, 64, 96, 128].map((x) => <line key={x} y1="0" y2="90" x1={x} x2={x} stroke={line} />)}
          <path d="M16 14 C 48 96, 96 96, 144 10" fill="none" stroke={C.cyan} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="52" y1="78" x2="118" y2="60" stroke={C.orange} strokeWidth="2" strokeLinecap="round" />
          <circle cx="85" cy="69" r="4" fill={C.orange} />
        </>
      );
    case 'physics':
      return (
        <>
          <ellipse cx="104" cy="45" rx="46" ry="18" fill="none" stroke={line} strokeWidth="1.5" />
          <ellipse cx="104" cy="45" rx="46" ry="18" fill="none" stroke={C.cyan} strokeWidth="2" transform="rotate(60 104 45)" />
          <ellipse cx="104" cy="45" rx="46" ry="18" fill="none" stroke={line} strokeWidth="1.5" transform="rotate(120 104 45)" />
          <circle cx="104" cy="45" r="6" fill={C.orange} />
          <circle cx="127" cy="85" r="3.5" fill={C.cyan} />
          <path d="M14 62 l10 -14 l-6 0 l8 -14" fill="none" stroke={C.orange} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'chemistry': {
      const hex = (cx: number, cy: number, r = 15) => Array.from({ length: 6 }, (_, i) => `${cx + r * Math.cos((Math.PI / 3) * i + Math.PI / 6)},${cy + r * Math.sin((Math.PI / 3) * i + Math.PI / 6)}`).join(' ');
      return (
        <>
          <polygon points={hex(96, 40)} fill="none" stroke={strong} strokeWidth="2" />
          <polygon points={hex(122, 55)} fill="none" stroke={C.cyan} strokeWidth="2" />
          <polygon points={hex(70, 55)} fill="none" stroke={line} strokeWidth="2" />
          <line x1="96" y1="25" x2="96" y2="10" stroke={strong} strokeWidth="2" strokeLinecap="round" />
          <circle cx="96" cy="8" r="4" fill={C.orange} />
          <line x1="135" y1="62" x2="148" y2="70" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    }
    case 'biology':
      return (
        <>
          <path d="M40 8 C 80 30, 80 60, 40 82" fill="none" stroke={strong} strokeWidth="2.2" strokeLinecap="round" transform="translate(40 0)" />
          <path d="M80 8 C 40 30, 40 60, 80 82" fill="none" stroke="rgb(var(--c-success))" strokeWidth="2.2" strokeLinecap="round" transform="translate(40 0)" />
          {[20, 33, 57, 70].map((y, i) => <line key={y} x1={i % 3 === 0 ? 86 : 92} x2={i % 3 === 0 ? 114 : 108} y1={y} y2={y} stroke={line} strokeWidth="2" strokeLinecap="round" />)}
          <circle cx="100" cy="45" r="4" fill={C.orange} />
        </>
      );
    case 'english':
      return (
        <>
          {[26, 38, 50, 62].map((y, i) => <line key={y} x1="62" x2={[142, 128, 138, 104][i]} y1={y} y2={y} stroke={i === 1 ? C.orange : line} strokeWidth="3" strokeLinecap="round" />)}
          <path d="M22 54 q0 -18 16 -22 M40 54 q0 -18 16 -22" fill="none" stroke={strong} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'arabic':
      return (
        <>
          <rect x="78" y="19" width="52" height="52" fill="none" stroke={C.cyan} strokeWidth="2" />
          <rect x="78" y="19" width="52" height="52" fill="none" stroke={C.orange} strokeWidth="2" transform="rotate(45 104 45)" />
          <circle cx="104" cy="45" r="11" fill="none" stroke={line} strokeWidth="2" />
          <circle cx="104" cy="45" r="3" fill={C.white} />
          {[24, 40, 56].map((y) => <line key={y} x1="16" x2="46" y1={y} y2={y} stroke={line} strokeWidth="2" strokeLinecap="round" />)}
        </>
      );
    case 'cs':
      return (
        <>
          <path d="M50 28 l-18 17 l18 17 M110 28 l18 17 l-18 17" fill="none" stroke={strong} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="88" y1="22" x2="72" y2="68" stroke={C.cyan} strokeWidth="3" strokeLinecap="round" />
          <rect x="136" y="60" width="10" height="3.5" rx="1.75" fill={C.orange} />
        </>
      );
    default:
      return (
        <>
          <circle cx="104" cy="42" r="20" fill="none" stroke={strong} strokeWidth="2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="104" y1="12" x2="104" y2="4" stroke={line} strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 104 42)`} />)}
          <circle cx="104" cy="42" r="5" fill={C.orange} />
        </>
      );
  }
}

export function CourseCover({ subject, className, rounded = true }: { subject: SubjectKey; className?: string; rounded?: boolean }) {
  return (
    <div className={cn('relative aspect-[16/9] w-full overflow-hidden', coverBg[subject], rounded && 'rounded-ctl', className)} aria-hidden>
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <Motif subject={subject} />
      </svg>
    </div>
  );
}

/* ───────────── Status badges ───────────── */

const assignmentTone: Record<AssignmentStatus, BadgeTone> = { pending: 'neutral', submitted: 'info', graded: 'success', overdue: 'danger' };
export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  const t = useT();
  return <Badge tone={assignmentTone[status]}>{t(`common.status.assignment.${status}`)}</Badge>;
}

const assessmentTone: Record<AssessmentStatus, BadgeTone> = { locked: 'neutral', scheduled: 'neutral', available: 'brand', inProgress: 'warning', passed: 'success', failed: 'danger', exhausted: 'danger' };
export function AssessmentStatusBadge({ status }: { status: AssessmentStatus }) {
  const t = useT();
  return (
    <Badge tone={assessmentTone[status]} icon={status === 'locked' ? Lock : undefined}>
      {t(`common.status.assessment.${status}`)}
    </Badge>
  );
}

export function SessionStatusBadge({ status }: { status: LiveSession['status'] }) {
  const t = useT();
  if (status === 'live') return <Badge tone="success" dot pulse>{t('common.status.session.live')}</Badge>;
  return <Badge tone={status === 'missed' ? 'danger' : 'neutral'}>{t(`common.status.session.${status}`)}</Badge>;
}

export function LessonStatusIcon({ status, locked, size = 20 }: { status: LessonStatus; locked?: boolean; size?: number }) {
  if (locked) return <Lock size={size - 2} className="text-ink4" aria-hidden />;
  if (status === 'completed') return <CheckCircle2 size={size} className="text-success" aria-hidden />;
  if (status === 'inProgress') return <PlayCircle size={size} className="text-cyan-ink" aria-hidden />;
  return <Circle size={size} className="text-line2" aria-hidden />;
}

const toolNames: Record<LiveSession['tool'], string> = { zoom: 'Zoom', meet: 'Google Meet', teams: 'Teams' };
export function ToolBadge({ tool }: { tool: LiveSession['tool'] }) {
  return (
    <Badge tone="blue" icon={Video}>
      {toolNames[tool]}
    </Badge>
  );
}

/* ───────────── Course cards ───────────── */

export function CourseCard({
  course,
  progress,
  teacher,
  onClick,
  badge,
  footer,
}: {
  course: Course;
  progress?: CourseProgress;
  teacher?: Teacher;
  onClick?: () => void;
  badge?: ReactNode;
  footer?: ReactNode;
}) {
  const L = useL();
  const t = useT();
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <button type="button" onClick={onClick} className="press flex w-full items-stretch gap-3 p-3 text-start active:bg-sunken">
        <div className="w-[104px] shrink-0 self-start">
          <CourseCover subject={course.subject} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-2">
            <h3 className="auto-dir line-clamp-2 min-w-0 flex-1 text-body font-semibold text-ink">{L(course.title)}</h3>
            {badge}
          </div>
          {teacher && <p className="mt-0.5 truncate text-caption text-ink3">{L(teacher.name)}</p>}
          {progress && (
            <div className="mt-auto pt-2">
              <div className="mb-1 flex items-center justify-between text-micro font-semibold text-ink3">
                <span>{t('common.lessonsProgress', { done: progress.done, total: progress.total })}</span>
                <span className="tnum text-ink2">{progress.percent}%</span>
              </div>
              <ProgressBar value={progress.percent} tone={progress.status === 'completed' ? 'success' : 'cyan'} />
            </div>
          )}
        </div>
      </button>
      {footer && <div className="border-t border-line px-3 py-2.5">{footer}</div>}
    </div>
  );
}

/** Cover-on-top card for catalogue grids and carousels. */
export function CourseTile({ course, teacher, onClick, meta, badge, className }: { course: Course; teacher?: Teacher; onClick?: () => void; meta?: ReactNode; badge?: ReactNode; className?: string }) {
  const L = useL();
  return (
    <button type="button" onClick={onClick} className={cn('press flex flex-col overflow-hidden rounded-card border border-line bg-surface text-start active:bg-sunken', className)}>
      <div className="relative">
        <CourseCover subject={course.subject} rounded={false} />
        {badge && <div className="absolute start-2 top-2">{badge}</div>}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="auto-dir line-clamp-2 text-body font-semibold text-ink">{L(course.title)}</h3>
        {teacher && <p className="mt-0.5 truncate text-caption text-ink3">{L(teacher.name)}</p>}
        {meta && <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-micro font-medium text-ink3">{meta}</div>}
      </div>
    </button>
  );
}

/* ───────────── Live session card ───────────── */

export function SessionCard({
  session,
  course,
  teacher,
  onOpen,
  action,
  compact,
}: {
  session: LiveSession;
  course?: Course;
  teacher?: Teacher;
  onOpen?: () => void;
  action?: ReactNode;
  compact?: boolean;
}) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  const live = session.status === 'live';
  return (
    <div className={cn('rounded-card border bg-surface', live ? 'border-success/40' : 'border-line')}>
      <button type="button" onClick={onOpen} className="press block w-full p-4 text-start active:bg-sunken">
        <div className="flex items-center gap-2">
          <SessionStatusBadge status={session.status} />
          {!compact && <ToolBadge tool={session.tool} />}
          <span className="tnum ms-auto text-caption text-ink3">{t('common.minutesShort', { n: session.durationMin })}</span>
        </div>
        <h3 className="auto-dir mt-2.5 line-clamp-2 text-body font-semibold text-ink">{L(session.title)}</h3>
        <p className="mt-0.5 truncate text-caption text-ink3">{[teacher && L(teacher.name), course && L(course.title)].filter(Boolean).join(' · ')}</p>
        <p className={cn('mt-2 flex items-center gap-1.5 text-caption font-medium', live ? 'text-success-ink' : 'text-ink2')}>
          <Clock size={14} aria-hidden />
          {live ? t('common.startedAgo', { when: fmt.rel(session.startsAt) }) : fmt.when(session.startsAt)}
        </p>
      </button>
      {action && <div className="px-4 pb-4">{action}</div>}
    </div>
  );
}

/* ───────────── Tasks & deadlines ───────────── */

export function dueTone(task: { overdue: boolean; urgent: boolean }): 'danger' | 'warning' | 'neutral' {
  return task.overdue ? 'danger' : task.urgent ? 'warning' : 'neutral';
}

export function TaskRow({ task, course, onClick }: { task: TaskItem; course?: Course; onClick?: () => void }) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  const tone = dueTone(task);
  return (
    <button type="button" onClick={onClick} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <IconTile icon={task.type === 'assignment' ? FileText : ClipboardCheck} tone={tone === 'danger' ? 'red' : task.type === 'assignment' ? 'orange' : 'cyan'} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-semibold text-ink">{L(task.title)}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-caption">
          <span className={cn('font-semibold', tone === 'danger' && 'text-danger-ink', tone === 'warning' && 'text-warning-ink', tone === 'neutral' && 'text-ink2')}>
            {task.overdue ? t('common.overdueSince', { when: fmt.rel(task.dueAt) }) : t(task.scheduled ? 'common.opensOn' : 'common.dueOn', { when: fmt.when(task.dueAt) })}
          </span>
        </span>
        {course && <span className="block truncate text-caption text-ink3">{L(course.title)}</span>}
      </span>
      <ChevronEnd />
    </button>
  );
}

/** Compact deadline tile for horizontal carousels on Home. */
export function DeadlineCard({ task, course, onClick }: { task: TaskItem; course?: Course; onClick?: () => void }) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  const tone = dueTone(task);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('press flex w-[232px] shrink-0 flex-col rounded-card border p-3.5 text-start', tone === 'danger' ? 'border-danger/35 bg-tint-red' : 'border-line bg-surface active:bg-sunken')}
    >
      <span className="flex items-center gap-2">
        <Badge tone={tone === 'neutral' ? 'neutral' : tone} icon={task.type === 'assignment' ? FileText : ClipboardCheck}>
          {t(`common.taskType.${task.type}`)}
        </Badge>
        {task.overdue && <span className="text-micro font-bold uppercase tracking-wide text-danger-ink">{t('common.status.assignment.overdue')}</span>}
      </span>
      <span className="auto-dir mt-2 line-clamp-2 min-h-[2.75em] text-body font-semibold text-ink">{L(task.title)}</span>
      {course && <span className="mt-0.5 truncate text-caption text-ink3">{L(course.title)}</span>}
      <span className={cn('mt-2.5 flex items-center gap-1.5 text-caption font-semibold', tone === 'danger' && 'text-danger-ink', tone === 'warning' && 'text-warning-ink', tone === 'neutral' && 'text-ink2')}>
        <Timer size={14} aria-hidden />
        {task.overdue ? fmt.rel(task.dueAt) : fmt.when(task.dueAt)}
      </span>
    </button>
  );
}

/* ───────────── Teacher feedback ───────────── */

const feedbackTone: Record<Feedback['kind'], BadgeTone> = { grade: 'info', praise: 'success', improve: 'warning', note: 'neutral', attendance: 'danger' };

export function FeedbackCard({ feedback, teacher, course, onClick, clamp = true }: { feedback: Feedback; teacher?: Teacher; course?: Course; onClick?: () => void; clamp?: boolean }) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  return (
    <button type="button" onClick={onClick} className="press block w-full rounded-card border border-line bg-surface p-4 text-start active:bg-sunken">
      <span className="flex items-center gap-3">
        {teacher && <Avatar name={L(teacher.name)} tone={teacher.tone} size={36} />}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-caption font-semibold text-ink">{teacher ? L(teacher.name) : ''}</span>
            {!feedback.read && <span className="h-2 w-2 shrink-0 rounded-full bg-orange" aria-label={t('common.unread')} />}
          </span>
          <span className="block truncate text-micro text-ink3">{[course && L(course.title), fmt.rel(feedback.at)].filter(Boolean).join(' · ')}</span>
        </span>
        {feedback.score ? (
          <span className="tnum shrink-0 rounded-ctl bg-tint-cyan px-2 py-1 text-caption font-bold text-cyan-ink">
            {feedback.score.value}/{feedback.score.max}
          </span>
        ) : (
          <Badge tone={feedbackTone[feedback.kind]}>{t(`common.feedbackKind.${feedback.kind}`)}</Badge>
        )}
      </span>
      <span className={cn('auto-dir mt-3 block text-body text-ink', feedback.read ? 'font-medium' : 'font-semibold')}>{L(feedback.title)}</span>
      <span className={cn('auto-dir mt-1 text-caption text-ink2', clamp ? 'line-clamp-2' : 'block')}>{L(feedback.body)}</span>
    </button>
  );
}

/* ───────────── Leaderboard row ───────────── */

export function LeaderRowView({ row, compact }: { row: LeaderRow; compact?: boolean }) {
  const L = useL();
  const t = useT();
  const fmt = useFmt();
  return (
    <div className={cn('flex items-center gap-3 px-4', compact ? 'py-2.5' : 'py-3', row.isMe && 'bg-tint-blue')}>
      <span className={cn('tnum w-6 shrink-0 text-center text-caption font-bold', row.rank <= 3 ? 'text-orange-ink' : 'text-ink3')}>{row.rank}</span>
      <Avatar name={L(row.name)} tone={row.tone} size={compact ? 32 : 36} />
      <span className="min-w-0 flex-1 truncate text-body font-medium text-ink">
        {L(row.name)}
        {row.isMe && <span className="ms-1.5 text-caption font-semibold text-cyan-ink">{t('common.you')}</span>}
      </span>
      <span className="tnum shrink-0 text-caption font-bold text-orange-ink">{t('common.xpValue', { n: fmt.num(row.xp) })}</span>
    </div>
  );
}

/* ───────────── Quiz option ───────────── */

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed';

export function QuizOption({
  label,
  marker,
  state = 'idle',
  multi,
  onClick,
  disabled,
}: {
  label: string;
  /** A, B, C… */
  marker?: string;
  state?: OptionState;
  multi?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const styles: Record<OptionState, string> = {
    idle: 'border-line2 bg-surface',
    selected: 'border-cyan bg-tint-cyan',
    correct: 'border-success bg-tint-green',
    wrong: 'border-danger bg-tint-red',
    missed: 'border-success border-dashed bg-surface',
  };
  const markerStyles: Record<OptionState, string> = {
    idle: 'border-line2 text-ink3',
    selected: 'border-cyan-ink bg-cyan-ink text-surface',
    correct: 'border-success bg-success text-white',
    wrong: 'border-danger bg-danger text-white',
    missed: 'border-success text-success-ink',
  };
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={state === 'selected' || state === 'correct' || state === 'wrong'}
      disabled={disabled}
      onClick={onClick}
      className={cn('flex min-h-[56px] w-full items-center gap-3 rounded-card border px-3.5 py-3 text-start transition-colors', styles[state], !disabled && 'press')}
    >
      <span className={cn('grid h-7 w-7 shrink-0 place-items-center border text-caption font-bold transition-colors', multi ? 'rounded-[7px]' : 'rounded-full', markerStyles[state])}>
        {state === 'correct' || (state === 'selected' && multi) ? <Check size={15} strokeWidth={3} aria-hidden /> : state === 'wrong' ? <X size={15} strokeWidth={3} aria-hidden /> : marker}
      </span>
      <span className="auto-dir min-w-0 flex-1 text-body text-ink">{label}</span>
    </button>
  );
}

/* ───────────── Countdown ───────────── */

/** Seconds left until an ISO deadline, ticking every second; calls onExpire exactly once. */
export function useCountdown(expiresAt?: string, onExpire?: () => void): number | undefined {
  const compute = () => (expiresAt ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000)) : undefined);
  const [left, setLeft] = useState(compute);
  const fired = useRef(false);
  const cb = useRef(onExpire);
  cb.current = onExpire;
  useEffect(() => {
    fired.current = false;
    setLeft(compute());
    if (!expiresAt) return;
    const id = window.setInterval(() => {
      const v = compute()!;
      setLeft(v);
      if (v <= 0 && !fired.current) {
        fired.current = true;
        window.clearInterval(id);
        cb.current?.();
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);
  return left;
}

export function TimerPill({ seconds, onDark }: { seconds: number; onDark?: boolean }) {
  const fmt = useFmt();
  const t = useT();
  const low = seconds <= 60;
  return (
    <span
      role="timer"
      aria-label={t('common.timeLeft')}
      className={cn(
        'tnum inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-caption font-bold',
        low ? 'bg-danger text-white' : onDark ? 'bg-white/12 text-white' : 'bg-tint-slate text-ink',
        low && seconds > 0 && 'animate-pulse-dot',
      )}
    >
      <Timer size={15} aria-hidden />
      {fmt.clock(seconds)}
    </span>
  );
}

/* ───────────── Files ───────────── */

const fileIcons: Record<FileKind, LucideIcon> = { pdf: FileText, doc: FileText, image: FileImage, sheet: FileSpreadsheet, slides: Presentation, zip: FileArchive, other: Paperclip };

export function fileKindOf(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'txt', 'rtf', 'md'].includes(ext)) return 'doc';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'heic'].includes(ext)) return 'image';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'sheet';
  if (['ppt', 'pptx', 'key'].includes(ext)) return 'slides';
  if (['zip', 'rar', '7z'].includes(ext)) return 'zip';
  return 'other';
}

export function FileChip({ file, onRemove, onOpen }: { file: FileRef; onRemove?: () => void; onOpen?: () => void }) {
  const fmt = useFmt();
  const t = useT();
  const Icon = fileIcons[file.kind] ?? Paperclip;
  return (
    <div className="flex items-center gap-3 rounded-ctl border border-line bg-surface py-1.5 ps-2.5 pe-1">
      <IconTile icon={Icon} tone="cyan" size={36} />
      <button type="button" disabled={!onOpen} onClick={onOpen} className="min-w-0 flex-1 text-start">
        <span className="block truncate text-caption font-semibold text-ink" dir="ltr">
          {file.name}
        </span>
        <span className="tnum block text-micro text-ink3">{fmt.fileSize(file.sizeKb)}</span>
      </button>
      {onRemove ? <IconButton icon={X} label={t('common.remove')} size={18} onClick={onRemove} className="h-10 w-10" /> : <span className="w-2" />}
    </div>
  );
}

/**
 * Simulated upload: the chosen file never leaves the device — only its name, size and type are kept.
 */
export function FileUpload({ files, onChange, max = 3, sampleName = 'Homework_Ahmed.pdf' }: { files: FileRef[]; onChange: (files: FileRef[]) => void; max?: number; sampleName?: string }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const full = files.length >= max;
  const add = (list: FileRef[]) => onChange([...files, ...list].slice(0, max));
  return (
    <div className="space-y-2">
      {files.map((f, i) => (
        <FileChip key={`${f.name}-${i}`} file={f} onRemove={() => onChange(files.filter((_, j) => j !== i))} />
      ))}
      {!full && (
        <div className="rounded-card border border-dashed border-line2 bg-surface p-4 text-center">
          <span className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-tint-cyan text-cyan-ink">
            <Upload size={20} aria-hidden />
          </span>
          <p className="text-caption font-semibold text-ink">{t('common.upload.title')}</p>
          <p className="mt-0.5 text-micro text-ink3">{t('common.upload.hint', { max })}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button size="sm" variant="outline" icon={Paperclip} onClick={() => input.current?.click()}>
              {t('common.upload.choose')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => add([{ name: sampleName, sizeKb: 486, kind: fileKindOf(sampleName) }])}>
              {t('common.upload.sample')}
            </Button>
          </div>
          <input
            ref={input}
            type="file"
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)), kind: fileKindOf(f.name) }));
              if (picked.length) add(picked);
              e.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );
}

/* ───────────── Chat ───────────── */

export function ChatBubble({ mine, children, time, author, attachments, typing }: { mine?: boolean; children?: ReactNode; time?: string; author?: string; attachments?: FileRef[]; typing?: boolean }) {
  return (
    <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      {author && <span className="mb-1 px-1 text-micro font-semibold text-ink3">{author}</span>}
      <div className={cn('max-w-[84%] rounded-[16px] px-3.5 py-2.5 text-body', mine ? 'rounded-ee-[4px] bg-navy text-white' : 'rounded-es-[4px] border border-line bg-surface text-ink')}>
        {typing ? (
          <span className="flex h-5 items-center gap-1" aria-label="…">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-ink4" style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </span>
        ) : (
          <div className="auto-dir whitespace-pre-wrap break-words">{children}</div>
        )}
        {attachments?.map((f, i) => (
          <div key={i} className={cn('mt-2 flex items-center gap-2 rounded-ctl px-2.5 py-1.5 text-caption', mine ? 'bg-white/12' : 'bg-sunken')} dir="ltr">
            <Paperclip size={14} aria-hidden />
            <span className="truncate">{f.name}</span>
          </div>
        ))}
      </div>
      {time && <span className="tnum mt-1 px-1 text-micro text-ink3">{time}</span>}
    </div>
  );
}

export function ChatComposer({
  onSend,
  placeholder,
  disabled,
  allowAttach,
  leading,
}: {
  onSend: (text: string, attachments: FileRef[]) => void;
  placeholder?: string;
  disabled?: boolean;
  allowAttach?: boolean;
  leading?: ReactNode;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [files, setFiles] = useState<FileRef[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const can = (text.trim().length > 0 || files.length > 0) && !disabled;
  const send = () => {
    if (!can) return;
    onSend(text.trim(), files);
    setText('');
    setFiles([]);
    if (area.current) area.current.style.height = '';
  };
  return (
    <div className="shrink-0 border-t border-line bg-surface pb-safe">
      <div className="px-2 py-2">
      {files.length > 0 && (
        <div className="mb-2 space-y-1.5 px-1">
          {files.map((f, i) => (
            <FileChip key={i} file={f} onRemove={() => setFiles(files.filter((_, j) => j !== i))} />
          ))}
        </div>
      )}
      <div className="flex items-end gap-1">
        {leading}
        {allowAttach && (
          <>
            <IconButton icon={Paperclip} label={t('common.attach')} onClick={() => input.current?.click()} />
            <input
              ref={input}
              type="file"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFiles([...files, { name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)), kind: fileKindOf(f.name) }].slice(0, 3));
                e.target.value = '';
              }}
            />
          </>
        )}
        <textarea
          ref={area}
          rows={1}
          value={text}
          disabled={disabled}
          placeholder={placeholder ?? t('common.typeMessage')}
          aria-label={placeholder ?? t('common.typeMessage')}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(120, e.target.scrollHeight)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          className="auto-dir my-1 max-h-[120px] min-h-[40px] flex-1 resize-none rounded-[20px] border border-line2 bg-app px-4 py-2 text-body text-ink placeholder:text-ink4 focus:border-cyan focus:outline-none"
        />
        <button
          type="button"
          aria-label={t('common.send')}
          disabled={!can}
          onClick={send}
          className={cn('press mb-1 grid h-10 w-10 shrink-0 place-items-center rounded-full', can ? 'bg-orange text-onaccent' : 'bg-line text-ink4')}
        >
          <Send size={18} aria-hidden className="rtl:-scale-x-100" />
        </button>
      </div>
      </div>
    </div>
  );
}

/* ───────────── Certificate artwork ───────────── */

export function CertificateArt({ certificate, learnerName, courseTitle, issuedLabel, className }: { certificate: Certificate; learnerName: string; courseTitle: string; issuedLabel?: string; className?: string }) {
  const t = useT();
  const earned = certificate.status === 'earned';
  const frame = earned ? 'rgb(var(--c-warning))' : 'rgb(var(--c-line2))';
  return (
    <div className={cn('relative overflow-hidden rounded-ctl', earned ? 'bg-tint-amber' : 'bg-sunken', className)}>
      <svg viewBox="0 0 400 283" className="block h-auto w-full" role="img" aria-label={courseTitle}>
        <rect x="10" y="10" width="380" height="263" rx="6" fill="none" stroke={frame} strokeWidth="2.5" />
        <rect x="18" y="18" width="364" height="247" rx="3" fill="none" stroke={frame} strokeWidth="0.8" />
        <g transform="translate(184 34)">
          <rect width="32" height="32" rx="8" fill="rgb(var(--c-navy))" />
          <path d="M8 22V10l8 7 8-7v12" fill="none" stroke="rgb(var(--c-orange))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <text x="200" y="92" textAnchor="middle" fontSize="11" fontWeight="700" letterSpacing="2" fill="rgb(var(--c-ink3))">
          {t(certificate.kind === 'course' ? 'common.certificate.ofCompletion' : 'common.certificate.ofAchievement')}
        </text>
        <text x="200" y="134" textAnchor="middle" fontSize="26" fontWeight="700" fill={earned ? 'rgb(var(--c-ink))' : 'rgb(var(--c-ink4))'}>
          {learnerName}
        </text>
        <line x1="120" x2="280" y1="148" y2="148" stroke={frame} strokeWidth="1" />
        <text x="200" y="172" textAnchor="middle" fontSize="10.5" fill="rgb(var(--c-ink3))">
          {t('common.certificate.forCompleting')}
        </text>
        <text x="200" y="196" textAnchor="middle" fontSize="15" fontWeight="600" fill={earned ? 'rgb(var(--c-ink))' : 'rgb(var(--c-ink3))'}>
          {courseTitle.length > 44 ? `${courseTitle.slice(0, 43)}…` : courseTitle}
        </text>
        {earned && (
          <>
            <text x="38" y="246" fontSize="9" fill="rgb(var(--c-ink3))" direction="ltr">
              {certificate.number}
            </text>
            <text x="362" y="246" textAnchor="end" fontSize="9" fill="rgb(var(--c-ink3))">
              {issuedLabel}
            </text>
            <circle cx="200" cy="238" r="15" fill="none" stroke={frame} strokeWidth="1.6" />
            <path d="M193 238l5 5 9-10" fill="none" stroke={frame} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </svg>
      {certificate.status === 'locked' && (
        <div className="absolute inset-0 grid place-items-center bg-surface/55">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink3 shadow-float">
            <Lock size={20} aria-hidden />
          </span>
        </div>
      )}
    </div>
  );
}
