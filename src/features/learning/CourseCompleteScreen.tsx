import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Award, Check, SearchX, X } from 'lucide-react';
import { Button, CertificateArt, CourseCard, EmptyState, NavBar, Screen, SectionHeader, SkeletonDetail, StatRing, StateSwitch, StickyFooter, cn, useScreenState } from '@/components';
import { XP } from '@/data/rules';
import type { CourseProgress } from '@/data/derive';
import type { Course, Db } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive } from '@/state/selectors';
import { EnrollmentBadge, SuccessMark } from './shared';

interface Suggestion {
  course: Course;
  progress?: CourseProgress;
  reason: 'inProgress' | 'notStarted' | 'catalogue';
}

/** Next thing to learn: the enrolled course closest to the finish line, else an untouched one, else something from the catalogue. */
function suggestNext(db: Db, currentId: string): Suggestion | null {
  const enrolled = derive
    .enrolledCourses(db)
    .filter((c) => c.id !== currentId)
    .map((course) => ({ course, progress: derive.courseProgress(db, course.id) }));
  const inProgress = enrolled.filter((x) => x.progress.status === 'inProgress').sort((a, b) => b.progress.percent - a.progress.percent)[0];
  if (inProgress) return { ...inProgress, reason: 'inProgress' };
  const notStarted = enrolled.find((x) => x.progress.status === 'notStarted');
  if (notStarted) return { ...notStarted, reason: 'notStarted' };
  const catalogue = derive.catalogCourses(db).filter((c) => c.id !== currentId);
  const pick = catalogue.find((c) => c.enrollment === 'available') ?? catalogue.find((c) => c.enrollment === 'requestable');
  return pick ? { course: pick, reason: 'catalogue' } : null;
}

/** Shown right after the last lesson or quiz completes a course. Also works as a progress check for an unfinished course. */
export function CourseCompleteScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { courseId = '' } = useParams();
  const db = useDb();
  const course = db.courses[courseId];
  const screen = useScreenState('learning.complete');

  const model = useMemo(() => {
    if (!course || course.enrollment !== 'enrolled') return null;
    const progress = derive.courseProgress(db, course.id);
    const grade = derive.courseGrade(db, course.id);
    const average = grade.assessmentsAvg ?? grade.percent;
    const gates = course.chapters.map((c) => c.assessmentId).filter((id): id is string => !!id);
    return {
      progress,
      average: average != null ? Math.round(average) : undefined,
      quizzesLeft: gates.filter((id) => !derive.hasPassed(db, id)).length,
      certificate: course.certificateId ? db.certificates[course.certificateId] : undefined,
      next: suggestNext(db, course.id),
    };
  }, [db, course]);

  const coursePath = `/learning/course/${courseId}`;

  if (!course) {
    return (
      <Screen bar={<NavBar close={X} fallback="/learning/courses" />}>
        <EmptyState
          icon={SearchX}
          title={t('learning.notFound.title')}
          body={t('learning.notFound.body')}
          actionLabel={t('learning.notFound.toCourses')}
          onAction={() => navigate('/learning/courses', { replace: true })}
        />
      </Screen>
    );
  }
  if (!model) return <Navigate to={`/learning/explore/${course.id}`} replace />;

  const { progress, average, quizzesLeft, certificate, next } = model;
  const complete = !!course.completedAt;
  const earned = certificate?.status === 'earned' ? certificate : undefined;
  const lessonsLeft = progress.total - progress.done;
  const openNext = () => next && navigate(next.reason === 'catalogue' ? `/learning/explore/${next.course.id}` : `/learning/course/${next.course.id}`);
  const toMyCourses = () => navigate('/learning/courses');

  const suggestion = next && (
    <section className="space-y-3">
      <SectionHeader title={t(`learning.complete.next.${next.reason}`)} />
      <CourseCard
        course={next.course}
        teacher={db.teachers[next.course.teacherId]}
        progress={next.progress}
        badge={next.reason === 'catalogue' ? <EnrollmentBadge state={next.course.enrollment} /> : undefined}
        onClick={openNext}
      />
    </section>
  );

  const footer =
    screen.state !== 'ready' ? undefined : !complete ? (
      <StickyFooter>
        <Button block onClick={() => navigate(coursePath, { replace: true })}>
          {t('learning.complete.keepGoing')}
        </Button>
      </StickyFooter>
    ) : (
      <StickyFooter>
        <div className="space-y-1">
          {earned ? (
            <Button block icon={Award} onClick={() => navigate(`/progress/certificates/${earned.id}`)}>
              {t('learning.complete.viewCertificate')}
            </Button>
          ) : next ? (
            <Button block onClick={openNext}>
              {t(`learning.complete.openNext.${next.reason}`)}
            </Button>
          ) : (
            <Button block onClick={toMyCourses}>
              {t('learning.complete.toMyCourses')}
            </Button>
          )}
          {(earned || next) && (
            <Button block variant="ghost" onClick={toMyCourses}>
              {t('learning.complete.toMyCourses')}
            </Button>
          )}
        </div>
      </StickyFooter>
    );

  return (
    <Screen bar={<NavBar close={X} title={t(complete ? 'learning.complete.title' : 'learning.complete.progressTitle')} fallback={coursePath} />} footer={footer}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {complete ? (
          <>
            <div className="flex flex-col items-center pt-4 text-center" role="status">
              <SuccessMark size={88} />
              <p className="overline mt-5">{t('learning.complete.kicker', { name: L(db.learner.firstName) })}</p>
              <h2 className="auto-dir mt-1 text-title font-bold text-ink">{L(course.title)}</h2>
              {course.completedAt && <p className="mt-1 text-caption text-ink3">{t('learning.complete.completedOn', { date: fmt.dateLong(course.completedAt) })}</p>}
            </div>

            <dl className="grid grid-cols-3 rounded-card border border-line bg-surface">
              <Stat label={t('learning.complete.lessons')} value={fmt.num(progress.done)} />
              <Stat label={t('learning.complete.average')} value={average != null ? fmt.pct(average) : t('learning.complete.noAverage')} divided />
              <Stat label={t('learning.complete.xp')} value={t('learning.complete.xpValue', { n: fmt.num(XP.courseComplete) })} accent divided />
            </dl>

            {earned && (
              <section className="space-y-3">
                <SectionHeader title={t('learning.complete.certificate')} />
                <CertificateArt
                  certificate={earned}
                  learnerName={L(db.learner.name)}
                  courseTitle={L(course.title)}
                  issuedLabel={earned.issuedAt ? fmt.dateLong(earned.issuedAt) : undefined}
                  className="border border-line"
                />
                <p className="text-caption text-ink3">{t('learning.complete.certificateHint')}</p>
              </section>
            )}

            {suggestion}
          </>
        ) : (
          <>
            <div className="flex flex-col items-center pt-4 text-center">
              <StatRing value={progress.percent} size={112} stroke={9} label={t('learning.course.progressLabel', { percent: progress.percent })}>
                <span className="text-title font-bold">{fmt.pct(progress.percent)}</span>
              </StatRing>
              <p className="overline mt-5">{t('learning.complete.notYetKicker')}</p>
              <h2 className="auto-dir mt-1 text-title font-bold text-ink">{L(course.title)}</h2>
              <p className="tnum mt-1 text-body text-ink2">{t('common.lessonsProgress', { done: progress.done, total: progress.total })}</p>
            </div>

            <section className="space-y-3">
              <SectionHeader title={t('learning.complete.remaining')} />
              <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                <Requirement done={lessonsLeft === 0} label={lessonsLeft === 0 ? t('learning.complete.lessonsAllDone') : t('learning.complete.lessonsLeft', { count: lessonsLeft })} doneLabel={t('common.done')} />
                {course.chapters.some((c) => c.assessmentId) && (
                  <Requirement done={quizzesLeft === 0} label={quizzesLeft === 0 ? t('learning.complete.quizzesAllDone') : t('learning.complete.quizzesLeft', { count: quizzesLeft })} doneLabel={t('common.done')} />
                )}
              </ul>
              <p className="text-caption text-ink3">{t(certificate ? 'learning.complete.remainingHint' : 'learning.complete.remainingHintNoCertificate', { xp: fmt.num(XP.courseComplete) })}</p>
            </section>
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}

function Stat({ label, value, accent, divided }: { label: string; value: string; accent?: boolean; divided?: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-col-reverse items-center justify-end px-2 py-4 text-center', divided && 'border-s border-line')}>
      <dt className="mt-0.5 text-micro font-medium text-ink3">{label}</dt>
      <dd className={cn('tnum text-display font-bold', accent ? 'text-orange-ink' : 'text-ink')} dir="ltr">
        {value}
      </dd>
    </div>
  );
}

function Requirement({ done, label, doneLabel }: { done: boolean; label: string; doneLabel: string }) {
  return (
    <li className="flex min-h-[52px] items-center gap-3 px-4 py-3">
      <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border', done ? 'border-success bg-success text-white' : 'border-line2 bg-surface')} aria-hidden>
        {done && <Check size={14} strokeWidth={3} />}
      </span>
      <span className={cn('tnum min-w-0 flex-1 text-body', done ? 'text-ink3' : 'font-medium text-ink')}>{label}</span>
      {done && <span className="sr-only">{doneLabel}</span>}
    </li>
  );
}
