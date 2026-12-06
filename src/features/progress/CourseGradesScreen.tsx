import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, GraduationCap } from 'lucide-react';
import { Avatar, Button, EmptyState, ListGroup, ListRow, MeterRow, NavBar, Notice, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, StickyFooter, useScreenState } from '@/components';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useCourseGrade, useCourseProgress, useGradeRows } from '@/state/selectors';
import { DASH, GradeDetailSheet, GradeRowItem, InlineEmpty, LetterTile } from './shared';

/** Weights of the course grade — the same rule as derive.courseGrade. */
const WEIGHT = { assessments: 60, assignments: 40 } as const;

export function CourseGradesScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { courseId = '' } = useParams();
  const screen = useScreenState('progress.courseGrades');
  const course = useDb((s) => s.courses[courseId]);
  const teacher = useDb((s) => (course ? s.teachers[course.teacherId] : undefined));
  const allRows = useGradeRows();
  const grade = useCourseGrade(courseId);
  const progress = useCourseProgress(courseId);
  const [selectedId, setSelectedId] = useState<ID | null>(null);

  const rows = useMemo(() => allRows.filter((r) => r.courseId === courseId), [allRows, courseId]);
  const selected = selectedId ? rows.find((r) => r.id === selectedId) : undefined;

  if (!course) {
    return (
      <Screen bar={<NavBar title={t('progress.course.title')} fallback="/progress/grades" />}>
        <EmptyState icon={GraduationCap} title={t('progress.course.notFoundTitle')} body={t('progress.course.notFoundBody')} actionLabel={t('progress.course.backToGrades')} onAction={() => navigate('/progress/grades', { replace: true })} />
      </Screen>
    );
  }

  const enrolled = course.enrollment === 'enrolled';
  const a = grade.assessmentsAvg;
  const b = grade.assignmentsAvg;
  const both = a != null && b != null;
  const hasExercises = rows.some((r) => r.type === 'exercise');

  return (
    <Screen
      bar={<NavBar title={L(course.title)} subtitle={t('progress.course.title')} fallback="/progress/grades" />}
      footer={
        <StickyFooter>
          <Button block icon={BookOpen} onClick={() => navigate(enrolled ? `/learning/course/${course.id}` : `/learning/explore/${course.id}`)}>
            {t('progress.course.openCourse')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-16 w-2/3" />
            <Skeleton className="h-36 w-full rounded-card" />
            <SkeletonList rows={3} />
          </div>
        }
      >
        {/* Course grade */}
        <section className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="overline">{t('progress.course.gradeLabel')}</p>
            <p className="tnum mt-0.5 text-hero font-bold text-ink">{grade.percent != null ? fmt.pct(grade.percent) : DASH}</p>
            <p className="mt-0.5 text-caption text-ink3">{grade.percent != null ? t('progress.course.gradedItems', { n: grade.items }) : t('progress.course.noGrade')}</p>
          </div>
          {grade.letter && <LetterTile letter={grade.letter} size={56} />}
        </section>

        {/* Composition */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.course.compositionTitle')} />
          <div className="rounded-card border border-line bg-surface px-4 py-2">
            {a != null ? (
              <MeterRow label={t('progress.course.assessmentsWeight', { n: WEIGHT.assessments })} value={a} hint={t('progress.course.assessmentsHint')} />
            ) : (
              <MissingPart label={t('progress.course.assessmentsWeight', { n: WEIGHT.assessments })} hint={t('progress.course.assessmentsNone')} />
            )}
            {b != null ? (
              <MeterRow label={t('progress.course.assignmentsWeight', { n: WEIGHT.assignments })} value={b} hint={t('progress.course.assignmentsHint')} />
            ) : (
              <MissingPart label={t('progress.course.assignmentsWeight', { n: WEIGHT.assignments })} hint={t('progress.course.assignmentsNone')} />
            )}
            <div className="mt-1 border-t border-line py-3 text-caption text-ink2">
              {both ? (
                <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <bdi dir="ltr" className="tnum">
                    {`${Math.round(a)}% × ${WEIGHT.assessments / 100} + ${Math.round(b)}% × ${WEIGHT.assignments / 100}`}
                  </bdi>
                  <span className="tnum font-bold text-ink">{t('progress.course.equals', { n: grade.percent ?? 0 })}</span>
                </p>
              ) : (
                <p>{t(a != null || b != null ? 'progress.course.partialNote' : 'progress.course.emptyNote', { a: WEIGHT.assessments, b: WEIGHT.assignments })}</p>
              )}
            </div>
          </div>
        </section>

        {/* Lessons + teacher */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.course.learningTitle')} />
          <ListGroup>
            <div className="px-4 py-1">
              <MeterRow label={t('progress.course.lessonProgress')} value={progress.percent} hint={t('common.lessonsProgress', { done: progress.done, total: progress.total })} tone={progress.status === 'completed' ? 'success' : 'cyan'} />
            </div>
            {teacher && <ListRow leading={<Avatar name={L(teacher.name)} tone={teacher.tone} />} title={L(teacher.name)} subtitle={L(teacher.title)} />}
          </ListGroup>
        </section>

        {/* Rows */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.course.itemsTitle')} count={rows.length || undefined} />
          {rows.length ? (
            <>
              <ListGroup>
                {rows.map((r) => (
                  <GradeRowItem key={r.id} row={r} showCourse={false} onClick={() => setSelectedId(r.id)} />
                ))}
              </ListGroup>
              {hasExercises && <Notice tone="info">{t('progress.course.exerciseNote')}</Notice>}
            </>
          ) : (
            <div className="rounded-card border border-line bg-surface">
              <InlineEmpty icon={GraduationCap} title={t('progress.course.itemsEmptyTitle')} body={t('progress.course.itemsEmptyBody')} />
            </div>
          )}
        </section>
      </StateSwitch>

      <GradeDetailSheet row={selected} onClose={() => setSelectedId(null)} />
    </Screen>
  );
}

function MissingPart({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="py-2">
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-caption font-semibold text-ink">{label}</span>
        <span className="text-caption font-bold text-ink4" aria-hidden>
          {DASH}
        </span>
      </p>
      <p className="mt-1 text-micro text-ink3">{hint}</p>
    </div>
  );
}
