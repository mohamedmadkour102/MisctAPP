import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, Check, ListFilter, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { BottomSheet, Button, Chip, ChipRow, CourseTile, EmptyState, NavBar, Screen, SearchField, SectionHeader, Skeleton, StateSwitch, cn, useDisclosure, useScreenState } from '@/components';
import type { CategoryKey, Course, CourseLevel, EnrollmentState } from '@/data/types';
import { useT } from '@/i18n';
import { useDb } from '@/state/db';
import { EnrollmentBadge, courseHaystack, courseTotals, fold, setLearningView, useLearningView } from './shared';

const CATEGORIES: CategoryKey[] = ['math', 'science', 'languages', 'technology', 'skills', 'university'];
const LEVELS: CourseLevel[] = ['beginner', 'intermediate', 'advanced'];
/** Catalogue order: what the learner can act on first. */
const STATE_RANK: Record<EnrollmentState, number> = { available: 0, requestable: 1, pending: 2, enrolled: 3 };

/** L11 — the school catalogue. */
export function ExploreScreen() {
  const t = useT();
  const navigate = useNavigate();
  const db = useDb();
  const screen = useScreenState('learning.explore');
  const query = useLearningView((s) => s.exploreQuery);
  const category = useLearningView((s) => s.exploreCategory);
  const level = useLearningView((s) => s.exploreLevel);
  const sheet = useDisclosure();
  const [draftLevel, setDraftLevel] = useState<CourseLevel | 'all'>(level);

  const q = fold(query);
  const searching = q.length > 0;

  const model = useMemo(() => {
    const all = db.courseOrder
      .map((id) => db.courses[id])
      .filter(Boolean)
      .map((course) => {
        const teacher = db.teachers[course.teacherId];
        return { course, teacher, lessons: courseTotals(db, course).lessons, haystack: courseHaystack(course, teacher, t) };
      });
    const byState = <T extends { course: Course }>(list: T[]) => [...list].sort((a, b) => STATE_RANK[a.course.enrollment] - STATE_RANK[b.course.enrollment]);
    // Enrolled courses stay out of the catalogue unless the learner searches for them.
    const base = byState(all.filter((r) => (searching ? r.haystack.includes(q) : r.course.enrollment !== 'enrolled')));
    return { base, featured: byState(all.filter((r) => r.course.featured)), notEnrolled: all.filter((r) => r.course.enrollment !== 'enrolled').length };
  }, [db, t, q, searching]);

  const inLevel = model.base.filter((r) => level === 'all' || r.course.level === level);
  const inCategory = model.base.filter((r) => category === 'all' || r.course.category === category);
  const results = inLevel.filter((r) => category === 'all' || r.course.category === category);
  const categories = CATEGORIES.map((key) => ({ key, count: inLevel.filter((r) => r.course.category === key).length })).filter((c) => c.count > 0 || c.key === category);
  const filtered = category !== 'all' || level !== 'all';
  const showFeatured = !searching && !filtered && model.featured.length > 0;

  const open = (course: Course) => navigate(course.enrollment === 'enrolled' ? `/learning/course/${course.id}` : `/learning/explore/${course.id}`);
  const resetFilters = () => setLearningView({ exploreCategory: 'all', exploreLevel: 'all' });
  const openSheet = () => {
    setDraftLevel(level);
    sheet.show();
  };

  const meta = (course: Course, lessons: number) => (
    <>
      <span>{t(`common.level.${course.level}`)}</span>
      <span className="tnum">{t('common.lessonsCount', { count: lessons })}</span>
    </>
  );

  return (
    <Screen
      bar={
        <>
          <NavBar title={t('learning.explore.title')} fallback="/learning/courses" border={false} />
          <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 pb-3">
            <SearchField className="min-w-0 flex-1" value={query} onChange={(v) => setLearningView({ exploreQuery: v })} placeholder={t('learning.explore.searchPlaceholder')} />
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={level === 'all' ? t('learning.explore.levelFilter') : t('learning.explore.levelFilterActive', { level: t(`common.level.${level}`) })}
              onClick={openSheet}
              className={cn('press grid h-12 w-12 shrink-0 place-items-center rounded-ctl border', level === 'all' ? 'border-line2 bg-surface text-ink2 active:bg-sunken' : 'border-navy bg-navy text-white')}
            >
              <SlidersHorizontal size={20} aria-hidden />
            </button>
          </div>
        </>
      }
    >
      <StateSwitch {...screen} skeleton={<ExploreSkeleton />} empty={<EmptyState icon={BookOpenCheck} title={t('learning.explore.emptyTitle')} body={t('learning.explore.emptyBody')} />}>
        {model.notEnrolled === 0 && !searching ? (
          <EmptyState
            icon={BookOpenCheck}
            title={t('learning.explore.allEnrolledTitle')}
            body={t('learning.explore.allEnrolledBody')}
            actionLabel={t('learning.explore.toMyCourses')}
            onAction={() => navigate('/learning/courses')}
          />
        ) : (
          <>
            {showFeatured && (
              <section className="space-y-3">
                <SectionHeader title={t('learning.explore.featured')} />
                <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                  {model.featured.map(({ course, teacher, lessons }) => (
                    <CourseTile
                      key={course.id}
                      course={course}
                      teacher={teacher}
                      className="w-[272px] shrink-0"
                      badge={<EnrollmentBadge state={course.enrollment} onCover />}
                      meta={
                        <>
                          {meta(course, lessons)}
                          <span className="tnum">{t('learning.facts.hours', { count: course.estimatedHours })}</span>
                        </>
                      }
                      onClick={() => open(course)}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-3">
              <ChipRow>
                {level !== 'all' && (
                  <Chip selected icon={X} onClick={() => setLearningView({ exploreLevel: 'all' })}>
                    {t(`common.level.${level}`)}
                  </Chip>
                )}
                <Chip selected={category === 'all'} count={inLevel.length} onClick={() => setLearningView({ exploreCategory: 'all' })}>
                  {t('common.all')}
                </Chip>
                {categories.map((c) => (
                  <Chip key={c.key} selected={category === c.key} count={c.count} onClick={() => setLearningView({ exploreCategory: category === c.key ? 'all' : c.key })}>
                    {t(`common.category.${c.key}`)}
                  </Chip>
                ))}
              </ChipRow>

              <SectionHeader title={searching ? t('learning.explore.results') : category === 'all' ? t('learning.explore.allCourses') : t(`common.category.${category}`)} count={results.length} />

              {results.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {results.map(({ course, teacher, lessons }) => (
                    <CourseTile key={course.id} course={course} teacher={teacher} badge={<EnrollmentBadge state={course.enrollment} onCover />} meta={meta(course, lessons)} onClick={() => open(course)} />
                  ))}
                </div>
              ) : searching ? (
                <EmptyState
                  icon={SearchX}
                  title={t('learning.explore.noSearchTitle', { q: query.trim() })}
                  body={t(filtered ? 'learning.explore.noSearchFilteredBody' : 'learning.explore.noSearchBody')}
                  actionLabel={t(filtered ? 'learning.explore.resetFilters' : 'learning.explore.clearSearch')}
                  onAction={filtered ? resetFilters : () => setLearningView({ exploreQuery: '' })}
                />
              ) : (
                <EmptyState icon={ListFilter} title={t('learning.explore.noFilterTitle')} body={t('learning.explore.noFilterBody')} actionLabel={t('learning.explore.resetFilters')} onAction={resetFilters} />
              )}
            </section>
          </>
        )}
      </StateSwitch>

      <BottomSheet
        open={sheet.open}
        onClose={sheet.hide}
        title={t('learning.explore.levelTitle')}
        subtitle={t('learning.explore.levelSubtitle')}
        footer={
          <div className="flex gap-2.5">
            <Button
              variant="outline"
              disabled={draftLevel === 'all'}
              onClick={() => setDraftLevel('all')}
            >
              {t('common.reset')}
            </Button>
            <Button
              block
              onClick={() => {
                setLearningView({ exploreLevel: draftLevel });
                sheet.hide();
              }}
            >
              {t('common.apply')}
            </Button>
          </div>
        }
      >
        <div role="radiogroup" aria-label={t('learning.explore.levelTitle')} className="divide-y divide-line">
          {(['all', ...LEVELS] as const).map((value) => {
            const on = draftLevel === value;
            const count = value === 'all' ? inCategory.length : inCategory.filter((r) => r.course.level === value).length;
            return (
              <button key={value} type="button" role="radio" aria-checked={on} onClick={() => setDraftLevel(value)} className="press flex min-h-[56px] w-full items-center gap-3 text-start">
                <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors', on ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface')}>
                  {on && <Check size={14} strokeWidth={3} aria-hidden />}
                </span>
                <span className={cn('min-w-0 flex-1 text-body', on ? 'font-semibold text-ink' : 'text-ink')}>{value === 'all' ? t('learning.explore.allLevels') : t(`common.level.${value}`)}</span>
                <span className="tnum text-caption text-ink3">{t('learning.coursesCount', { count })}</span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </Screen>
  );
}

function ExploreSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex gap-2">
        {['w-16', 'w-24', 'w-20', 'w-24'].map((w, i) => (
          <Skeleton key={i} className={cn('h-9', w)} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-card border border-line bg-surface">
            <Skeleton className="aspect-[16/9] w-full" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
