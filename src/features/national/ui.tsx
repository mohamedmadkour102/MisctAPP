/** Pieces shared by the screens of the module. */
import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, CircleAlert, LayoutGrid, TrendingUp, XCircle, type LucideIcon } from 'lucide-react';
import { Avatar, Badge, Button, IconButton, ProgressBar, SubjectIcon, TimerPill, cn, useCountdown, type BadgeTone } from '@/components';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { examById, nudgeById, type NAttempt, type NSubjectId, type NudgeState } from './data';
import { answeredCount, buildInsights, levelOf, type Insights, type Level } from './logic';
import { markNudgeRead, sweepExpired, useNational } from './store';

/* ───────────── Derived state ───────────── */

/** Mastery, gaps, plan, next step and guidance — recomputed whenever the learner's work changes. */
export function useInsights(): Insights {
  const profile = useNational((s) => s.profile);
  const attempts = useNational((s) => s.attempts);
  const refs = useNational((s) => s.refs);
  return useMemo(() => buildInsights({ profile, attempts, refs }), [profile, attempts, refs]);
}

/* ───────────── Subject artwork ───────────── */

const subjectTone: Record<NSubjectId | 'all', string> = {
  math: 'bg-tint-blue text-cyan-ink',
  physics: 'bg-tint-cyan text-cyan-ink',
  chemistry: 'bg-tint-orange text-orange-ink',
  biology: 'bg-tint-green text-success-ink',
  english: 'bg-tint-amber text-warning-ink',
  arabic: 'bg-tint-slate text-ink2',
  all: 'bg-navy text-white',
};

/** Square tile with the subject's icon; without a subject it stands for "all subjects". */
export function SubjectTile({ subject, size = 40 }: { subject?: NSubjectId; size?: number }) {
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-ctl', subjectTone[subject ?? 'all'])} style={{ width: size, height: size }} aria-hidden>
      {subject ? <SubjectIcon subject={subject} size={Math.round(size * 0.5)} /> : <LayoutGrid size={Math.round(size * 0.5)} aria-hidden />}
    </span>
  );
}

export function useSubjectName() {
  const t = useT();
  return (subject?: NSubjectId) => (subject ? t(`common.subject.${subject}`) : t('national.allSubjects'));
}

/* ───────────── Mastery ───────────── */

const levelTone: Record<Level, 'success' | 'cyan' | 'danger'> = { strong: 'success', developing: 'cyan', weak: 'danger' };
const levelBadge: Record<Level, BadgeTone> = { strong: 'success', developing: 'info', weak: 'danger' };
const levelIcon: Record<Level, LucideIcon> = { strong: CheckCircle2, developing: TrendingUp, weak: CircleAlert };

/** Mastery level as a word with an icon — never colour alone. */
export function LevelBadge({ percent }: { percent: number }) {
  const t = useT();
  const level = levelOf(percent);
  return (
    <Badge tone={levelBadge[level]} icon={levelIcon[level]}>
      {t(`national.level.${level}`)}
    </Badge>
  );
}

const levelInk: Record<Level, string> = { strong: 'text-success-ink', developing: 'text-cyan-ink', weak: 'text-danger-ink' };

/**
 * A mastery bar coloured by threshold with "x of y correct · level" underneath. Same look as the
 * kit's MeterRow, but the label may wrap (curriculum standards are long) and the level has an icon.
 */
export function MasteryMeter({ label, percent, correct, total, extra, onClick }: { label: string; percent: number; correct?: number; total?: number; extra?: string; onClick?: () => void }) {
  const t = useT();
  const level = levelOf(percent);
  const Icon = levelIcon[level];
  const parts = [correct != null && total != null ? t('national.correctOf', { n: correct, total }) : null, extra].filter(Boolean);
  const body = (
    <>
      <span className="mb-1.5 flex items-start justify-between gap-3">
        <span className="auto-dir min-w-0 text-caption font-semibold text-ink">{label}</span>
        <span className="tnum shrink-0 text-caption font-bold text-ink">{Math.round(percent)}%</span>
      </span>
      <ProgressBar value={percent} tone={levelTone[level]} thick label={label} />
      <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-micro text-ink3">
        <span className={cn('inline-flex items-center gap-1 font-semibold', levelInk[level])}>
          <Icon size={12} aria-hidden />
          {t(`national.level.${level}`)}
        </span>
        {parts.map((x) => (
          <span key={x} className="tnum">
            · {x}
          </span>
        ))}
      </span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="press block w-full py-3 text-start">
      {body}
    </button>
  ) : (
    <div className="py-3">{body}</div>
  );
}

/* ───────────── Small layout pieces ───────────── */

/** Three or four figures side by side in one bordered strip. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex rounded-card border border-line bg-surface', className)}>{children}</div>;
}
export function Stat({ value, label, tone }: { value: ReactNode; label: string; tone?: 'default' | 'success' | 'danger' }) {
  return (
    <div className="min-w-0 flex-1 border-s border-line px-3 py-3 text-center first:border-s-0">
      <p className={cn('tnum truncate text-title font-bold', tone === 'success' ? 'text-success-ink' : tone === 'danger' ? 'text-danger-ink' : 'text-ink')}>{value}</p>
      <p className="mt-0.5 text-micro font-medium text-ink3">{label}</p>
    </div>
  );
}

/** Pass / not passed with an icon. */
export function PassBadge({ passed }: { passed: boolean }) {
  const t = useT();
  return (
    <Badge tone={passed ? 'success' : 'danger'} icon={passed ? CheckCircle2 : XCircle}>
      {t(passed ? 'national.passed' : 'national.notPassed')}
    </Badge>
  );
}

/** Numbered step marker used in instructions, onboarding and the practice plan. */
export function StepDot({ n, done }: { n: number; done?: boolean }) {
  return (
    <span className={cn('tnum grid h-7 w-7 shrink-0 place-items-center rounded-full text-caption font-bold', done ? 'bg-success text-white' : 'bg-tint-slate text-ink2')}>
      {done ? <Check size={15} strokeWidth={3} aria-hidden /> : n}
    </span>
  );
}

/* ───────────── Resume banner ───────────── */

/** The exam the learner is sitting right now, with a live countdown. Shown on the module home and the exam screens. */
export function ResumeBanner({ attempt, className }: { attempt: NAttempt; className?: string }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const left = useCountdown(attempt.deadline, () => sweepExpired());
  const exam = attempt.examId ? examById[attempt.examId] : undefined;
  const answered = answeredCount(attempt);
  const total = attempt.questionIds.length;
  if (!exam) return null;
  return (
    <section className={cn('rounded-card bg-navy p-4 text-white', className)} aria-label={t('national.resume.label')}>
      <div className="flex items-center gap-2">
        <Badge tone="warning" dot pulse>
          {t('national.resume.badge')}
        </Badge>
        <span className="ms-auto">{left != null && <TimerPill seconds={left} onDark />}</span>
      </div>
      <h2 className="auto-dir mt-3 text-heading font-bold">{L(exam.title)}</h2>
      <p className="tnum mt-0.5 text-caption text-white/70">{t('national.answeredOf', { n: answered, total })}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={t('national.answeredOf', { n: answered, total })}>
        <div className="h-full rounded-full bg-cyan transition-[width] duration-300" style={{ width: `${(answered / total) * 100}%` }} />
      </div>
      <p className="mt-3 text-caption text-white/70">{t('national.resume.note')}</p>
      <Button block className="mt-3" iconEnd={ArrowRight} flipIcon onClick={() => navigate(`/national/attempt/${attempt.id}`)}>
        {t('national.resume.action')}
      </Button>
    </section>
  );
}

/* ───────────── Teacher nudge ───────────── */

export function NudgeCard({ state }: { state: NudgeState }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const nudge = nudgeById[state.id];
  const teacher = useDb((s) => (nudge ? s.teachers[nudge.teacherId] : undefined));
  if (!nudge) return null;
  return (
    <article className={cn('rounded-card border bg-surface p-4', state.read ? 'border-line' : 'border-orange/40')}>
      <div className="flex items-center gap-3">
        {teacher && <Avatar name={L(teacher.name)} tone={teacher.tone} size={36} />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="truncate text-caption font-semibold text-ink">{teacher ? L(teacher.name) : ''}</span>
            {!state.read && <span className="shrink-0 rounded-full bg-tint-orange px-1.5 py-px text-micro font-bold text-orange-ink">{t('national.nudges.new')}</span>}
          </p>
          <p className="truncate text-micro text-ink3">{[teacher && L(teacher.title), fmt.rel(state.at)].filter(Boolean).join(' · ')}</p>
        </div>
        {!state.read && <IconButton icon={Check} size={20} label={t('national.nudges.markRead')} onClick={() => markNudgeRead(state.id)} className="-me-2" />}
      </div>
      <p className={cn('auto-dir mt-3 text-body text-ink', !state.read && 'font-medium')}>{L(nudge.body)}</p>
      <Button
        size="sm"
        variant="tonal"
        className="mt-3"
        iconEnd={ArrowRight}
        flipIcon
        onClick={() => {
          markNudgeRead(state.id);
          navigate(nudge.link);
        }}
      >
        {L(nudge.actionLabel)}
      </Button>
    </article>
  );
}

/** Unread first, then newest first. */
export const sortNudges = (list: NudgeState[]) => [...list].sort((a, b) => Number(a.read) - Number(b.read) || (a.at < b.at ? 1 : -1));

/* ───────────── Formatting helpers ───────────── */

export const resultLink = (id: ID) => `/national/attempt/${id}/result`;

/* ───────────── Radio row ───────────── */

/** One option of a single-choice list (track, target major, subject filter, question pool). */
export function RadioRow({ selected, onSelect, title, subtitle, leading, meta, disabled }: { selected: boolean; onSelect: () => void; title: string; subtitle?: string; leading?: ReactNode; meta?: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn('flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start', disabled ? 'opacity-50' : 'press active:bg-sunken')}
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-medium text-ink">{title}</span>
        {subtitle && <span className="auto-dir mt-0.5 block text-caption text-ink3">{subtitle}</span>}
      </span>
      {meta}
      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', selected ? 'border-navy' : 'border-line2')} aria-hidden>
        {selected && <span className="h-2.5 w-2.5 rounded-full bg-navy" />}
      </span>
    </button>
  );
}
