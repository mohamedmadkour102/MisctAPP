import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Clock, Dumbbell, FileText, Landmark, MessageSquareText, type LucideIcon } from 'lucide-react';
import { Badge, BottomSheet, Button, ChevronEnd, FeedbackCard, IconTile, KeyValue, ListGroup, Notice, ProgressBar, SectionHeader, cn, toast, type BadgeTone } from '@/components';
import type { GradeRow } from '@/data/derive';
import type { Db } from '@/data/types';
import { parseDay } from '@/lib/time';
import { useFmt, useL, useLang, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useDemo } from '@/state/demo';
import { derive } from '@/state/selectors';

/* ───────────── Rules shared by the progress screens ───────────── */

/** Shown wherever a figure does not exist yet. */
export const DASH = '—';
/** Days in a row at which the streak bonus is awarded (see data/build.ts). */
export const STREAK_MILESTONES = [7, 21] as const;

/** The pass mark used by the school's assessments (they all share one); 60 when none exist. */
export function passMarkOf(db: Db): number {
  const counts = new Map<number, number>();
  for (const a of Object.values(db.assessments)) counts.set(a.passPercent, (counts.get(a.passPercent) ?? 0) + 1);
  let best = 60;
  let seen = 0;
  for (const [mark, n] of counts) {
    if (n > seen) {
      best = mark;
      seen = n;
    }
  }
  return best;
}

/** Overall average = every graded quiz, assignment and national exam. Practice exercises do not count. */
export function overallAverage(rows: GradeRow[]): number | undefined {
  const graded = rows.filter((r) => r.percent != null && r.type !== 'exercise');
  if (!graded.length) return undefined;
  return Math.round(graded.reduce((n, r) => n + (r.percent ?? 0), 0) / graded.length);
}

export function gradeBuckets(rows: GradeRow[], passMark: number) {
  let passed = 0;
  let improve = 0;
  let awaiting = 0;
  for (const r of rows) {
    if (r.status === 'awaiting') awaiting++;
    else if (r.status === 'failed' || (r.status === 'graded' && (r.percent ?? 0) < passMark)) improve++;
    else passed++;
  }
  return { passed, improve, awaiting };
}

export interface MonthGroup<T> {
  key: string;
  date: Date;
  rows: T[];
}
/** Keeps the incoming order; starts a new group whenever the calendar month changes. */
export function groupByMonth<T>(rows: T[], at: (row: T) => string): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  for (const row of rows) {
    const d = new Date(at(row));
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, date: d, rows: [row] });
  }
  return groups;
}

/** A day key (YYYY-MM-DD) as a local date at noon, safe to format in any display time zone. */
export function noonOf(day: string): Date {
  const d = parseDay(day);
  d.setHours(12, 0, 0, 0);
  return d;
}

/**
 * Day-level labels for chart axes and the streak strip. Day keys are local calendar days, so these
 * format in the device zone rather than the learner's display time zone.
 */
export function useDayFmt() {
  const lang = useLang();
  const fmt = useFmt();
  return useMemo(() => {
    const locale = lang === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB';
    const narrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    const dayMonth = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    return {
      /** "M" · "ن" — Arabic short weekday names are full words, so the conventional initial is used there. */
      weekdayInitial: (d: Date) => (lang === 'ar' ? narrow.format(d) : Array.from(fmt.weekdayShort(d))[0] ?? ''),
      /** "Mon" · "ن" */
      weekdayLabel: (d: Date) => (lang === 'ar' ? narrow.format(d) : fmt.weekdayShort(d)),
      /** "3 Dec" */
      dayMonth: (d: Date) => dayMonth.format(d),
    };
  }, [lang, fmt]);
}

/** "45 min" below an hour, "1 h 20 min" above. Unlike fmt.duration, zero stays zero. */
export function useMinutesLabel() {
  const t = useT();
  const fmt = useFmt();
  return useCallback((minutes: number) => (minutes < 60 ? t('common.minutesShort', { n: Math.max(0, Math.round(minutes)) }) : fmt.duration(minutes * 60)), [t, fmt]);
}

/* ───────────── Simulated long-running work (export, download) ───────────── */

/**
 * Determinate progress for work the real app would hand to the OS (building a report, saving a PDF).
 * Fails the same way useAction does while the presenter forces "offline" or "error".
 */
export function useSimulatedProgress(durationMs = 1800) {
  const t = useT();
  const [percent, setPercent] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const start = useCallback(
    (onDone: () => void) => {
      const forced = useDemo.getState().forced;
      if (forced === 'offline') {
        toast(t('common.offlineAction'), { tone: 'offline' });
        return;
      }
      const failAt = forced === 'error' ? 58 : undefined;
      window.clearInterval(timer.current);
      setPercent(0);
      setRunning(true);
      const began = Date.now();
      timer.current = window.setInterval(() => {
        const p = Math.min(100, Math.round(((Date.now() - began) / durationMs) * 100));
        if (failAt != null && p >= failAt) {
          window.clearInterval(timer.current);
          setRunning(false);
          setPercent(0);
          toast(t('common.actionFailed'), { tone: 'danger' });
          return;
        }
        setPercent(p);
        if (p >= 100) {
          window.clearInterval(timer.current);
          setRunning(false);
          onDone();
        }
      }, 90);
    },
    [durationMs, t],
  );

  return { percent, running, start };
}

/** Clipboard write with a fallback for browsers / webviews without the async clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/* ───────────── Small presentational pieces ───────────── */

export interface Figure {
  label: string;
  value: ReactNode;
}
/** One compact row of figures separated by hairlines — the alternative to a grid of stat cards. */
export function FigureStrip({ items, bare, className }: { items: Figure[]; bare?: boolean; className?: string }) {
  return (
    <dl className={cn('flex', !bare && 'rounded-card border border-line bg-surface', className)}>
      {items.map((it, i) => (
        <div key={it.label} className={cn('flex min-w-0 flex-1 flex-col-reverse justify-end px-2 text-center', bare ? 'py-0' : 'py-3', i > 0 && 'border-s border-line')}>
          <dt className="mt-0.5 text-micro text-ink3">{it.label}</dt>
          <dd className={cn('tnum font-bold text-ink', bare ? 'text-body' : 'text-heading')}>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const letterTones: Record<string, string> = {
  A: 'bg-tint-green text-success-ink',
  B: 'bg-tint-green text-success-ink',
  C: 'bg-tint-cyan text-cyan-ink',
  D: 'bg-tint-amber text-warning-ink',
  F: 'bg-tint-red text-danger-ink',
};
export function LetterTile({ letter, size = 36 }: { letter?: string; size?: number }) {
  return (
    <span
      dir="ltr"
      className={cn('inline-grid shrink-0 place-items-center rounded-ctl font-bold', letter ? letterTones[letter] ?? 'bg-tint-slate text-ink2' : 'bg-tint-slate text-ink4')}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.44) }}
      aria-hidden={!letter}
    >
      {letter ?? DASH}
    </span>
  );
}

/** Plain text block for an honest "nothing to chart yet" state inside a section. */
export function InlineEmpty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-2 py-6 text-center">
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-tint-slate text-ink2">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <p className="text-body font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-[280px] text-caption text-ink3">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ───────────── Gradebook rows ───────────── */

type TileTone = NonNullable<Parameters<typeof IconTile>[0]['tone']>;

export const gradeTypeIcon: Record<GradeRow['type'], LucideIcon> = { assessment: ClipboardCheck, assignment: FileText, exercise: Dumbbell, national: Landmark };
const gradeTypeTone: Record<GradeRow['type'], TileTone> = { assessment: 'cyan', assignment: 'orange', exercise: 'slate', national: 'navy' };
const gradeStatusTone: Record<GradeRow['status'], BadgeTone> = { passed: 'success', failed: 'danger', graded: 'info', awaiting: 'warning' };

export function GradeStatusBadge({ status }: { status: GradeRow['status'] }) {
  const t = useT();
  return (
    <Badge tone={gradeStatusTone[status]} icon={status === 'awaiting' ? Clock : undefined}>
      {t(`progress.grades.status.${status}`)}
    </Badge>
  );
}

export function GradeRowItem({ row, onClick, showCourse = true }: { row: GradeRow; onClick: () => void; showCourse?: boolean }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const course = useDb((s) => (row.courseId ? s.courses[row.courseId] : undefined));
  const meta = [showCourse && course ? L(course.title) : '', fmt.day(row.at)].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={onClick} className="press flex w-full items-start gap-3 px-4 py-3 text-start active:bg-sunken">
      <IconTile icon={gradeTypeIcon[row.type]} tone={gradeTypeTone[row.type]} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-semibold text-ink">{L(row.title)}</span>
        <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">{meta}</span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge>{t(`common.taskType.${row.type}`)}</Badge>
          <GradeStatusBadge status={row.status} />
          {row.feedbackId && (
            <span role="img" aria-label={t('progress.grades.comment')} title={t('progress.grades.comment')} className="inline-grid h-6 w-6 place-items-center rounded-full bg-tint-blue text-cyan-ink">
              <MessageSquareText size={12} aria-hidden />
            </span>
          )}
        </span>
      </span>
      <span className="shrink-0 text-end">
        {row.percent != null ? (
          <>
            <span className="tnum block text-heading font-bold text-ink">{fmt.pct(row.percent)}</span>
            {row.scoreLabel && (
              <span className="block text-micro text-ink3">
                <bdi dir="ltr" className="tnum">
                  {row.scoreLabel}
                </bdi>
              </span>
            )}
          </>
        ) : (
          <span className="block text-heading font-bold text-ink4" aria-hidden>
            {DASH}
          </span>
        )}
      </span>
    </button>
  );
}

/** Detail of one gradebook row: score, attempts, the teacher's comment and the way to the source record. */
export function GradeDetailSheet({ row, onClose }: { row: GradeRow | undefined; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const db = useDb();
  const refId = row ? row.id.replace(/^g-/, '') : '';
  const hasAttempts = row?.type === 'assessment' || row?.type === 'exercise';
  const attempts = useMemo(() => (hasAttempts ? [...derive.submittedAttempts(db, refId)].reverse() : []), [db, refId, hasAttempts]);
  const passMark = useMemo(() => passMarkOf(db), [db]);

  if (!row) return null;

  const course = row.courseId ? db.courses[row.courseId] : undefined;
  const feedback = row.feedbackId ? db.feedback.find((f) => f.id === row.feedbackId) : undefined;
  const assessment = row.type === 'assessment' ? db.assessments[refId] : undefined;
  const bestId = row.link.startsWith('/learning/attempt/') ? row.link.split('/').pop() : undefined;
  const mark = assessment?.passPercent ?? passMark;
  const barTone = row.status === 'failed' || (row.percent ?? 0) < mark ? 'danger' : row.status === 'passed' ? 'success' : 'cyan';
  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={L(row.title)}
      subtitle={[t(`common.taskType.${row.type}`), course ? L(course.title) : ''].filter(Boolean).join(' · ')}
      footer={
        <Button block onClick={() => go(row.link)}>
          {t(`progress.grades.detail.open.${row.type}`)}
        </Button>
      }
    >
      <div className="space-y-5">
        {row.percent != null ? (
          <div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="tnum text-hero font-bold text-ink">{fmt.pct(row.percent)}</p>
                <p className="mt-0.5 text-caption text-ink3">
                  {row.scoreLabel && (
                    <>
                      <bdi dir="ltr" className="tnum font-semibold text-ink2">
                        {row.scoreLabel}
                      </bdi>
                      {' · '}
                    </>
                  )}
                  {t('progress.grades.detail.passMark', { n: mark })}
                </p>
              </div>
              <GradeStatusBadge status={row.status} />
            </div>
            <ProgressBar value={row.percent} tone={barTone} thick className="mt-3" label={t('common.score')} />
          </div>
        ) : (
          <Notice tone="warning" icon={Clock} title={t('progress.grades.detail.awaitingTitle')}>
            {t('progress.grades.detail.awaitingBody', { when: fmt.when(row.at) })}
          </Notice>
        )}

        <ListGroup>
          <KeyValue label={t('common.date')} value={fmt.when(row.at)} />
          {course && <KeyValue label={t('common.course')} value={L(course.title)} />}
          {row.attempts != null && (
            <KeyValue
              label={t('common.attempts')}
              value={<span className="tnum">{assessment ? t('progress.grades.detail.attemptsOf', { used: row.attempts, max: assessment.maxAttempts }) : row.attempts}</span>}
            />
          )}
        </ListGroup>

        {attempts.length > 0 && (
          <section className="space-y-2">
            <SectionHeader title={t('progress.grades.detail.attemptsTitle')} count={attempts.length} />
            <ListGroup>
              {attempts.map((a, i) => (
                <button key={a.id} type="button" onClick={() => go(`/learning/attempt/${a.id}`)} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start active:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-body font-medium text-ink">
                      <span className="tnum">{t('progress.grades.detail.attemptN', { n: attempts.length - i })}</span>
                      {a.id === bestId && attempts.length > 1 && <Badge tone="info">{t('progress.grades.detail.best')}</Badge>}
                    </span>
                    <span className="mt-0.5 block text-caption text-ink3">{fmt.when(a.submittedAt ?? a.startedAt)}</span>
                  </span>
                  <span className={cn('tnum shrink-0 text-body font-bold', a.kind === 'assessment' && !a.passed ? 'text-danger-ink' : 'text-ink')}>{fmt.pct(a.scorePercent ?? 0)}</span>
                  <ChevronEnd />
                </button>
              ))}
            </ListGroup>
          </section>
        )}

        {feedback && (
          <section className="space-y-2">
            <SectionHeader title={t('progress.grades.detail.commentTitle')} />
            <FeedbackCard feedback={feedback} teacher={db.teachers[feedback.teacherId]} course={feedback.courseId ? db.courses[feedback.courseId] : undefined} onClick={() => go(`/teachers/feedback/${feedback.id}`)} />
          </section>
        )}
      </div>
    </BottomSheet>
  );
}
