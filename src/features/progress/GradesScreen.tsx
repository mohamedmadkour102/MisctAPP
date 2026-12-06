import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, GraduationCap, SearchX, SlidersHorizontal } from 'lucide-react';
import { BottomSheet, Chip, ChipRow, EmptyState, ListGroup, ListRow, NavBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, useDisclosure, useScreenState } from '@/components';
import type { GradeRow } from '@/data/derive';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive, useEnrolledCourses, useGradeRows } from '@/state/selectors';
import { DASH, FigureStrip, GradeDetailSheet, GradeRowItem, LetterTile, gradeBuckets, groupByMonth, overallAverage, passMarkOf } from './shared';

type TypeFilter = 'all' | GradeRow['type'];
const typeFilters: TypeFilter[] = ['all', 'assessment', 'assignment', 'exercise', 'national'];

export function GradesScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('progress.grades');
  const db = useDb();
  const rows = useGradeRows();
  const courses = useEnrolledCourses();
  const coursePicker = useDisclosure();
  const [type, setType] = useState<TypeFilter>('all');
  const [courseId, setCourseId] = useState<ID | null>(null);
  const [selectedId, setSelectedId] = useState<ID | null>(null);

  const passMark = useMemo(() => passMarkOf(db), [db]);
  const average = useMemo(() => overallAverage(rows), [rows]);
  const buckets = useMemo(() => gradeBuckets(rows, passMark), [rows, passMark]);
  const counted = rows.filter((r) => r.percent != null && r.type !== 'exercise').length;

  const byCourse = useMemo(() => (courseId ? rows.filter((r) => r.courseId === courseId) : rows), [rows, courseId]);
  const visible = useMemo(() => (type === 'all' ? byCourse : byCourse.filter((r) => r.type === type)), [byCourse, type]);
  const groups = useMemo(() => groupByMonth(visible, (r) => r.at), [visible]);
  const selected = selectedId ? rows.find((r) => r.id === selectedId) : undefined;
  const course = courseId ? db.courses[courseId] : undefined;
  const courseGrade = useMemo(() => (courseId ? derive.courseGrade(db, courseId, rows) : undefined), [db, courseId, rows]);
  const filtered = type !== 'all' || courseId != null;

  const pickCourse = (id: ID | null) => {
    setCourseId(id);
    coursePicker.hide();
  };

  return (
    <Screen bar={<NavBar title={t('progress.grades.title')} fallback="/progress" />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-16 w-2/3" />
            <Skeleton className="h-[68px] w-full rounded-card" />
            <SkeletonList rows={5} />
          </div>
        }
        empty={<EmptyState icon={GraduationCap} title={t('progress.grades.emptyTitle')} body={t('progress.grades.emptyBody')} actionLabel={t('progress.grades.emptyAction')} onAction={() => navigate('/learning/tasks')} />}
      >
        {rows.length === 0 ? (
          <EmptyState icon={GraduationCap} title={t('progress.grades.emptyTitle')} body={t('progress.grades.emptyBody')} actionLabel={t('progress.grades.emptyAction')} onAction={() => navigate('/learning/tasks')} />
        ) : (
          <>
            {/* Summary */}
            <section className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="overline">{t('progress.grades.overall')}</p>
                  <p className="tnum mt-0.5 text-hero font-bold text-ink">{average != null ? fmt.pct(average) : DASH}</p>
                </div>
                {average != null && <LetterTile letter={derive.letterGrade(average)} size={52} />}
              </div>
              <p className="text-caption text-ink3">{counted > 0 ? t('progress.grades.overallHint', { n: counted }) : t('progress.grades.overallNone')}</p>
              <FigureStrip
                items={[
                  { label: t('progress.grades.passed'), value: buckets.passed },
                  { label: t('progress.grades.toImprove'), value: buckets.improve },
                  { label: t('progress.grades.awaiting'), value: buckets.awaiting },
                ]}
              />
            </section>

            {/* Filters + rows */}
            <section className="space-y-3">
              <ChipRow>
                <Chip icon={SlidersHorizontal} selected={courseId != null} onClick={coursePicker.show}>
                  <span className="auto-dir block max-w-[150px] truncate">{course ? L(course.title) : t('progress.grades.allCourses')}</span>
                </Chip>
                <span className="my-1.5 w-px shrink-0 bg-line2" aria-hidden />
                {typeFilters.map((f) => (
                  <Chip key={f} selected={type === f} onClick={() => setType(f)} count={f === 'all' ? byCourse.length : byCourse.filter((r) => r.type === f).length}>
                    {t(`progress.grades.filter.${f}`)}
                  </Chip>
                ))}
              </ChipRow>

              {course && (
                <ListGroup>
                  <ListRow
                    leading={<LetterTile letter={courseGrade?.letter} />}
                    title={t('progress.grades.courseGradeRow')}
                    subtitle={courseGrade?.percent != null ? t('progress.grades.courseGradeValue', { n: courseGrade.percent }) : t('progress.grades.courseGradeNone')}
                    chevron
                    onClick={() => navigate(`/progress/grades/course/${course.id}`)}
                  />
                </ListGroup>
              )}

              {groups.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title={t('progress.grades.filteredEmptyTitle')}
                  body={t('progress.grades.filteredEmptyBody')}
                  actionLabel={filtered ? t('progress.grades.clearFilters') : undefined}
                  onAction={() => {
                    setType('all');
                    setCourseId(null);
                  }}
                />
              ) : (
                groups.map((g) => (
                  <div key={g.key} className="space-y-2">
                    <SectionHeader title={fmt.monthYear(g.date)} count={g.rows.length} />
                    <ListGroup>
                      {g.rows.map((r) => (
                        <GradeRowItem key={r.id} row={r} onClick={() => setSelectedId(r.id)} showCourse={!courseId} />
                      ))}
                    </ListGroup>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </StateSwitch>

      <GradeDetailSheet row={selected} onClose={() => setSelectedId(null)} />

      <BottomSheet open={coursePicker.open} onClose={coursePicker.hide} title={t('progress.grades.coursePickerTitle')} padded={false}>
        <div role="radiogroup" aria-label={t('progress.grades.coursePickerTitle')} className="divide-y divide-line pb-2">
          {[null, ...courses.map((c) => c.id)].map((id) => {
            const on = id === courseId;
            const n = id ? rows.filter((r) => r.courseId === id).length : rows.length;
            return (
              <button key={id ?? 'all'} type="button" role="radio" aria-checked={on} onClick={() => pickCourse(id)} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start active:bg-sunken">
                <span className="min-w-0 flex-1">
                  <span className="auto-dir block truncate text-body font-medium text-ink">{id ? L(db.courses[id].title) : t('progress.grades.allCourses')}</span>
                  <span className="tnum block text-caption text-ink3">{t('progress.grades.itemsCount', { n })}</span>
                </span>
                {on && <Check size={20} className="shrink-0 text-cyan-ink" aria-hidden />}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </Screen>
  );
}
