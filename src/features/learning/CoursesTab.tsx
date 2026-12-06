import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, Check, Compass, ListFilter, Play, SearchX } from 'lucide-react';
import {
  Badge,
  Button,
  ChevronEnd,
  Chip,
  ChipRow,
  CourseCard,
  CourseCover,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  ProgressBar,
  SearchField,
  SectionHeader,
  Skeleton,
  SkeletonCards,
  StateSwitch,
  useScreenState,
} from '@/components';
import type { ContinueTarget } from '@/data/derive';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive, useContinueLearning } from '@/state/selectors';
import { EnrollmentBadge, courseHaystack, fold, lessonKindIcon, setLearningView, useLearningView, type CourseFilter } from './shared';

const FILTERS: CourseFilter[] = ['all', 'inProgress', 'completed', 'notStarted'];

/** Learning → Courses. Rendered inside the hub's padded scroll area. */
export function CoursesTab() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const db = useDb();
  const screen = useScreenState('learning.courses');
  const target = useContinueLearning();
  const filter = useLearningView((s) => s.coursesFilter);
  const query = useLearningView((s) => s.coursesQuery);

  const rows = useMemo(
    () =>
      derive.enrolledCourses(db).map((course) => {
        const teacher = db.teachers[course.teacherId];
        const certificate = course.certificateId ? db.certificates[course.certificateId] : undefined;
        return { course, teacher, certificate, progress: derive.courseProgress(db, course.id), haystack: courseHaystack(course, teacher, t) };
      }),
    [db, t],
  );
  const pending = useMemo(() => db.courseOrder.map((id) => db.courses[id]).filter((c) => c && c.enrollment === 'pending'), [db]);
  const catalogueCount = useMemo(() => derive.catalogCourses(db).filter((c) => c.enrollment !== 'pending').length, [db]);

  const counts: Record<CourseFilter, number> = {
    all: rows.length,
    inProgress: rows.filter((r) => r.progress.status === 'inProgress').length,
    completed: rows.filter((r) => r.progress.status === 'completed').length,
    notStarted: rows.filter((r) => r.progress.status === 'notStarted').length,
  };
  const q = fold(query);
  const visible = rows.filter((r) => (filter === 'all' || r.progress.status === filter) && (!q || r.haystack.includes(q)));

  const openExplore = () => navigate('/learning/explore');
  const searchCatalogue = () => {
    setLearningView({ exploreQuery: query.trim(), exploreCategory: 'all', exploreLevel: 'all' });
    navigate('/learning/explore');
  };

  const noCourses = (
    <EmptyState icon={BookOpen} title={t('learning.courses.emptyTitle')} body={t('learning.courses.emptyBody')} actionLabel={t('learning.courses.emptyAction')} onAction={openExplore} />
  );

  return (
    <StateSwitch {...screen} skeleton={<CoursesSkeleton />} empty={noCourses}>
      {target && <ContinueBlock target={target} />}

      {rows.length === 0 ? (
        noCourses
      ) : (
        <section className="space-y-3">
          <SectionHeader title={t('learning.courses.myCourses')} count={rows.length} />
          <SearchField value={query} onChange={(v) => setLearningView({ coursesQuery: v })} placeholder={t('learning.courses.searchPlaceholder')} />
          <ChipRow>
            {FILTERS.map((f) => (
              <Chip key={f} selected={filter === f} count={counts[f]} onClick={() => setLearningView({ coursesFilter: f })}>
                {t(`learning.courses.filter.${f}`)}
              </Chip>
            ))}
          </ChipRow>

          {visible.length > 0 ? (
            <div className="space-y-3">
              {visible.map(({ course, teacher, progress, certificate }) => {
                const completed = progress.status === 'completed';
                return (
                  <CourseCard
                    key={course.id}
                    course={course}
                    teacher={teacher}
                    progress={progress}
                    onClick={() => navigate(`/learning/course/${course.id}`)}
                    badge={
                      completed ? (
                        <Badge tone="success" icon={Check}>
                          {t('common.status.course.completed')}
                        </Badge>
                      ) : undefined
                    }
                    footer={
                      completed && certificate ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/progress/certificates/${certificate.id}`)}
                          className="press -mx-3 -my-2.5 flex min-h-[48px] w-[calc(100%+1.5rem)] items-center gap-2 px-3 text-start text-caption font-semibold text-cyan-ink active:bg-sunken"
                        >
                          <Award size={16} aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{t('learning.courses.viewCertificate')}</span>
                          <ChevronEnd size={16} className="text-cyan-ink" />
                        </button>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          ) : q ? (
            <EmptyState
              icon={SearchX}
              title={t('learning.courses.noSearchTitle', { q: query.trim() })}
              body={t('learning.courses.noSearchBody')}
              actionLabel={t('learning.courses.searchCatalogue')}
              onAction={searchCatalogue}
            />
          ) : (
            <EmptyState
              icon={ListFilter}
              title={t(`learning.courses.noFilterTitle.${filter}`)}
              body={t(`learning.courses.noFilterBody.${filter}`)}
              actionLabel={t('learning.courses.showAll')}
              onAction={() => setLearningView({ coursesFilter: 'all' })}
            />
          )}
        </section>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('learning.courses.pendingTitle')} count={pending.length} />
          <ListGroup>
            {pending.map((course) => (
              <ListRow
                key={course.id}
                leading={
                  <div className="w-14 shrink-0">
                    <CourseCover subject={course.subject} />
                  </div>
                }
                title={L(course.title)}
                subtitle={course.requestedAt ? t('learning.courses.requestedOn', { date: fmt.day(course.requestedAt) }) : t('learning.courses.awaitingSchool')}
                trailing={<EnrollmentBadge state="pending" />}
                chevron
                onClick={() => navigate(`/learning/explore/${course.id}`)}
              />
            ))}
          </ListGroup>
        </section>
      )}

      {rows.length > 0 && (
        <ListGroup>
          <ListRow
            leading={<IconTile icon={Compass} tone="cyan" />}
            title={t('learning.courses.exploreTitle')}
            subtitle={catalogueCount > 0 ? t('learning.courses.exploreBody', { count: catalogueCount }) : t('learning.courses.exploreBodyNone')}
            chevron
            onClick={openExplore}
          />
        </ListGroup>
      )}
    </StateSwitch>
  );
}

/** "Where did I stop?" — the single emphasised object on this tab, with the tab's one primary action. */
function ContinueBlock({ target }: { target: ContinueTarget }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { course, lesson, progress, resume } = target;
  const unitIndex = course.chapters.findIndex((c) => c.id === lesson.chapterId);
  const unit = course.chapters[unitIndex];
  const KindIcon = lessonKindIcon(lesson.kind);
  const remaining = Math.max(0, lesson.durationSec - lesson.positionSec);
  const heading = resume ? 'continueTitle' : progress.done === 0 ? 'startTitle' : 'nextTitle';

  return (
    <section className="space-y-3">
      <SectionHeader title={t(`learning.courses.${heading}`)} />
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <button type="button" onClick={() => navigate(`/learning/course/${course.id}`)} className="press flex w-full items-start gap-3 p-3 text-start active:bg-sunken">
          <div className="w-[104px] shrink-0">
            <CourseCover subject={course.subject} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="auto-dir truncate text-micro font-semibold text-ink3">{L(course.title)}</p>
            <h3 className="auto-dir mt-0.5 line-clamp-2 text-heading font-bold text-ink">{L(lesson.title)}</h3>
            {unit && (
              <p className="auto-dir mt-0.5 truncate text-caption text-ink3">
                {t('learning.unit', { n: unitIndex + 1 })} · {L(unit.title)}
              </p>
            )}
          </div>
        </button>
        <div className="space-y-3 px-3 pb-3">
          <p className="flex items-center gap-1.5 text-caption font-medium text-ink2">
            <KindIcon size={15} aria-hidden className="text-ink3" />
            <span>{t(`common.lessonKind.${lesson.kind}`)}</span>
            <span aria-hidden>·</span>
            <span className="tnum">{resume && remaining > 0 ? t('learning.courses.timeLeft', { time: fmt.duration(remaining) }) : fmt.duration(lesson.durationSec)}</span>
          </p>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-micro font-semibold text-ink3">
              <span>{t('common.lessonsProgress', { done: progress.done, total: progress.total })}</span>
              <span className="tnum text-ink2">{fmt.pct(progress.percent)}</span>
            </div>
            <ProgressBar value={progress.percent} label={t('learning.courses.progressLabel')} />
          </div>
          <Button block icon={Play} onClick={() => navigate(`/learning/lesson/${lesson.id}`)}>
            {t(resume ? 'learning.courses.resumeLesson' : 'learning.courses.startLesson')}
          </Button>
        </div>
      </div>
    </section>
  );
}

function CoursesSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-48 w-full rounded-card" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-12 w-full" />
        <SkeletonCards count={3} />
      </div>
    </div>
  );
}
