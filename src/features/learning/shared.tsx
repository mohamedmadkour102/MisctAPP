import { useEffect, useState, type ReactNode } from 'react';
import { BookOpenText, Check, ChevronDown, Clock, DoorOpen, Hourglass, KeyRound, Layers, ListVideo, MousePointerClick, Users, Video, type LucideIcon } from 'lucide-react';
import { create } from 'zustand';
import { Badge, IconTile, cn, type BadgeTone } from '@/components';
import { useFmt, useT, type TFn } from '@/i18n';
import type { CategoryKey, Course, CourseLevel, Db, EnrollmentState, LessonKind, Teacher } from '@/data/types';
import { onDemoReset } from '@/state/bridge';

/* ───────────── View state (kept while the app is open so "back" returns to the same list) ───────────── */

export type CourseFilter = 'all' | 'inProgress' | 'completed' | 'notStarted';

interface LearningView {
  coursesFilter: CourseFilter;
  coursesQuery: string;
  exploreQuery: string;
  exploreCategory: CategoryKey | 'all';
  exploreLevel: CourseLevel | 'all';
}
const initialView: LearningView = { coursesFilter: 'all', coursesQuery: '', exploreQuery: '', exploreCategory: 'all', exploreLevel: 'all' };

export const useLearningView = create<LearningView>()(() => ({ ...initialView }));
export const setLearningView = (patch: Partial<LearningView>) => useLearningView.setState(patch);
onDemoReset(() => useLearningView.setState({ ...initialView }));

/* ───────────── Search ───────────── */

/** Case-, accent- and diacritic-insensitive form (Arabic tashkeel, tatweel and alef/ya/ta variants folded). */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ًͯ-ٰٟـ]/g, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Everything a learner might type to find a course, in both languages. */
export function courseHaystack(course: Course, teacher: Teacher | undefined, t: TFn): string {
  return fold(
    [course.title.en, course.title.ar, course.code, teacher?.name.en, teacher?.name.ar, t(`common.subject.${course.subject}`), t(`common.category.${course.category}`), t(`common.level.${course.level}`)]
      .filter(Boolean)
      .join(' '),
  );
}

/* ───────────── Course numbers ───────────── */

export function courseTotals(db: Db, course: Course): { lessons: number; durationSec: number; units: number } {
  let lessons = 0;
  let durationSec = 0;
  for (const ch of course.chapters) {
    for (const id of ch.lessonIds) {
      const l = db.lessons[id];
      if (!l) continue;
      lessons += 1;
      durationSec += l.durationSec;
    }
  }
  return { lessons, durationSec, units: course.chapters.length };
}

/* ───────────── Enrolment state ───────────── */

const enrollmentTone: Record<EnrollmentState, BadgeTone> = { enrolled: 'success', available: 'info', requestable: 'warning', pending: 'neutral' };
const enrollmentInk: Record<EnrollmentState, string> = { enrolled: 'text-success-ink', available: 'text-cyan-ink', requestable: 'text-warning-ink', pending: 'text-ink2' };
const enrollmentIcon: Record<EnrollmentState, LucideIcon> = { enrolled: Check, available: DoorOpen, requestable: KeyRound, pending: Hourglass };

/** Enrolled / Open / Needs approval / Pending. `onCover` renders a solid pill that stays legible on any course artwork. */
export function EnrollmentBadge({ state, onCover }: { state: EnrollmentState; onCover?: boolean }) {
  const t = useT();
  const Icon = enrollmentIcon[state];
  if (!onCover) {
    return (
      <Badge tone={enrollmentTone[state]} icon={Icon}>
        {t(`learning.enrollment.${state}`)}
      </Badge>
    );
  }
  return (
    <span className={cn('inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface px-2 text-micro font-semibold', enrollmentInk[state])}>
      <Icon size={12} aria-hidden />
      {t(`learning.enrollment.${state}`)}
    </span>
  );
}

/* ───────────── Lessons ───────────── */

const kindIcons: Record<LessonKind, LucideIcon> = { video: Video, interactive: MousePointerClick, reading: BookOpenText };
export const lessonKindIcon = (kind: LessonKind): LucideIcon => kindIcons[kind] ?? Video;

/* ───────────── Course facts (level, duration, lessons, learners) ───────────── */

export function CourseFacts({ course, lessons }: { course: Course; lessons: number }) {
  const t = useT();
  const fmt = useFmt();
  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Layers, label: t('learning.facts.level'), value: t(`common.level.${course.level}`) },
    { icon: Clock, label: t('learning.facts.duration'), value: t('learning.facts.hours', { count: course.estimatedHours }) },
    { icon: ListVideo, label: t('learning.facts.lessons'), value: fmt.num(lessons) },
    { icon: Users, label: t('learning.facts.learners'), value: fmt.num(course.learnersCount) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {facts.map((f) => (
        <div key={f.label} className="flex min-w-0 items-center gap-2.5">
          <IconTile icon={f.icon} size={36} />
          <div className="min-w-0">
            <dt className="truncate text-micro text-ink3">{f.label}</dt>
            <dd className="tnum truncate text-caption font-semibold text-ink">{f.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/* ───────────── Expandable unit ───────────── */

export function UnitShell({
  index,
  title,
  subtitle,
  open,
  onToggle,
  status,
  children,
}: {
  index: number;
  title: string;
  subtitle?: ReactNode;
  open: boolean;
  onToggle: () => void;
  status?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <button type="button" aria-expanded={open} onClick={onToggle} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
        <span className="min-w-0 flex-1">
          <span className="overline block">{t('learning.unit', { n: index + 1 })}</span>
          <span className="auto-dir mt-0.5 block text-body font-semibold text-ink">{title}</span>
          {subtitle != null && <span className="mt-0.5 block text-caption text-ink3">{subtitle}</span>}
        </span>
        {status}
        <ChevronDown size={18} aria-hidden className={cn('text-ink3 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && <div className="divide-y divide-line border-t border-line">{children}</div>}
    </div>
  );
}

/* ───────────── Success mark (the one celebratory moment of a flow) ───────────── */

export function SuccessMark({ size = 80 }: { size?: number }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setShown(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const inner = Math.round(size * 0.62);
  return (
    <span className="grid shrink-0 animate-pop-in place-items-center rounded-full bg-tint-green" style={{ width: size, height: size }} aria-hidden>
      <span
        className={cn('grid place-items-center rounded-full bg-success text-white transition-[transform,opacity] duration-300 ease-out', shown ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
        style={{ width: inner, height: inner }}
      >
        <Check size={Math.round(inner * 0.56)} strokeWidth={3} />
      </span>
    </span>
  );
}
