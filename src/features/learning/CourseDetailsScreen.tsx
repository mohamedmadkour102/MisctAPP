import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Award, Check, CheckCircle2, ClipboardCheck, FlaskConical, GraduationCap, Lock, MessageCircle, PartyPopper, Play, RotateCcw, ScrollText, SearchX } from 'lucide-react';
import {
  AssessmentStatusBadge,
  Avatar,
  Badge,
  Button,
  Card,
  ChevronEnd,
  CourseCover,
  EmptyState,
  IconTile,
  LessonStatusIcon,
  ListGroup,
  ListRow,
  NavBar,
  ProgressBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StatRing,
  StateSwitch,
  cn,
  useScreenState,
  type BadgeTone,
} from '@/components';
import type { AssessmentState } from '@/data/derive';
import type { Assessment, CertificateStatus, Course, Db, ID, Lesson } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { openThread } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { derive } from '@/state/selectors';
import { CourseFacts, UnitShell, lessonKindIcon } from './shared';

interface UnitModel {
  id: ID;
  title: Course['chapters'][number]['title'];
  lessons: Lesson[];
  done: number;
  locked: boolean;
  /** The quiz that must be passed before this unit opens. */
  gate?: Assessment;
  assessment?: Assessment;
  assessmentState?: AssessmentState;
  complete: boolean;
}

type NextStep = { type: 'lesson'; lesson: Lesson; mode: 'start' | 'continue' | 'review' } | { type: 'assessment'; assessment: Assessment } | null;

function buildUnits(db: Db, course: Course): UnitModel[] {
  return course.chapters.map((ch, index) => {
    const lessons = ch.lessonIds.map((id) => db.lessons[id]).filter(Boolean);
    const locked = !derive.chapterUnlocked(db, course, index);
    let gate: Assessment | undefined;
    if (locked) {
      for (let i = 0; i < index && !gate; i++) {
        const id = course.chapters[i].assessmentId;
        if (id && !derive.hasPassed(db, id)) gate = db.assessments[id];
      }
    }
    const assessment = ch.assessmentId ? db.assessments[ch.assessmentId] : undefined;
    const assessmentState = assessment ? derive.assessmentState(db, assessment) : undefined;
    const done = lessons.filter((l) => l.status === 'completed').length;
    return {
      id: ch.id,
      title: ch.title,
      lessons,
      done,
      locked,
      gate,
      assessment,
      assessmentState,
      complete: lessons.length > 0 && done === lessons.length && (!assessment || assessmentState?.status === 'passed'),
    };
  });
}

/** What the primary button should open: the lesson in progress, the next open lesson, or the quiz that blocks the next unit. */
function findNextStep(course: Course, units: UnitModel[], completed: boolean, started: boolean): NextStep {
  const open = units.filter((u) => !u.locked).flatMap((u) => u.lessons);
  const all = units.flatMap((u) => u.lessons);
  if (completed) return all[0] ? { type: 'lesson', lesson: all[0], mode: 'review' } : null;
  const last = open.find((l) => l.id === course.lastLessonId && l.status === 'inProgress');
  const lesson = last ?? open.find((l) => l.status === 'inProgress') ?? open.find((l) => l.status !== 'completed');
  if (lesson) return { type: 'lesson', lesson, mode: started ? 'continue' : 'start' };
  const blocking = units.find((u) => !u.locked && u.assessment && u.assessmentState?.status !== 'passed');
  if (blocking?.assessment) return { type: 'assessment', assessment: blocking.assessment };
  return all[0] ? { type: 'lesson', lesson: all[0], mode: 'review' } : null;
}

const certificateTone: Record<CertificateStatus, BadgeTone> = { earned: 'success', inProgress: 'info', locked: 'neutral' };

/** L2 — an enrolled course: where the learner stands, what to do next, and everything inside the course. */
export function CourseDetailsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { courseId = '' } = useParams();
  const db = useDb();
  const course = db.courses[courseId];
  const screen = useScreenState('learning.course');
  const [toggled, setToggled] = useState<Record<ID, boolean>>({});
  const [aboutOpen, setAboutOpen] = useState(false);

  const model = useMemo(() => {
    if (!course || course.enrollment !== 'enrolled') return null;
    const units = buildUnits(db, course);
    const progress = derive.courseProgress(db, course.id);
    const next = findNextStep(course, units, progress.status === 'completed', progress.status !== 'notStarted');
    const remainingSec = units.flatMap((u) => u.lessons).reduce((n, l) => n + (l.status === 'completed' ? 0 : Math.max(0, l.durationSec - l.positionSec)), 0);
    return {
      units,
      progress,
      next,
      remainingSec,
      grade: derive.courseGrade(db, course.id),
      certificate: course.certificateId ? db.certificates[course.certificateId] : undefined,
      teacher: db.teachers[course.teacherId],
    };
  }, [db, course]);

  if (!course) {
    return (
      <Screen bar={<NavBar title={t('learning.course.title')} fallback="/learning/courses" />}>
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

  const { units, progress, next, remainingSec, grade, certificate, teacher } = model;
  const completed = progress.status === 'completed';
  const handsOn = course.handsOn;
  const mock = derive.mockExams(db).find((m) => m.courseId === course.id);
  const mockBest = mock ? derive.bestAttempt(db, mock.id) : undefined;
  const handsOnDone = handsOn ? handsOn.steps.filter((s) => handsOn.doneStepIds.includes(s.id)).length : 0;

  const nextChapterId = next?.type === 'lesson' ? next.lesson.chapterId : next?.assessment.chapterId;
  const defaultOpenId = completed ? undefined : nextChapterId ?? units[0]?.id;

  const messageTeacher = () => {
    const existing = getDb().threads.find((th) => th.teacherId === course.teacherId && th.courseId === course.id);
    const threadId = existing?.id ?? openThread(course.teacherId, course.title, { courseId: course.id });
    navigate(`/teachers/messages/${threadId}`);
  };
  const openNext = () => {
    if (!next) return;
    navigate(next.type === 'lesson' ? `/learning/lesson/${next.lesson.id}` : `/learning/assessment/${next.assessment.id}`);
  };

  const nextLabel = !next
    ? ''
    : next.type === 'assessment'
      ? t('learning.course.takeQuiz')
      : t(`learning.course.cta.${next.mode}`);
  const nextHint = !next
    ? ''
    : next.type === 'assessment'
      ? t('learning.course.nextQuiz', { title: L(next.assessment.title) })
      : next.mode === 'review'
        ? t('learning.course.reviewHint')
        : t(next.lesson.status === 'inProgress' ? 'learning.course.resumeLesson' : 'learning.course.nextLesson', { title: L(next.lesson.title) });

  return (
    <Screen padded={false} bar={<NavBar title={t(`common.category.${course.category}`)} fallback="/learning/courses" />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="p-4">
            <SkeletonDetail />
          </div>
        }
      >
        <div className="flex h-40 items-center overflow-hidden">
          <CourseCover subject={course.subject} rounded={false} />
        </div>

        <div className="space-y-6 px-4 pb-8 pt-4">
          <header className="space-y-3">
            <div>
              <h2 className="auto-dir text-title font-bold text-ink">{L(course.title)}</h2>
              <p className="mt-1 text-caption text-ink3">
                <span dir="ltr">{course.code}</span> · {t(`common.level.${course.level}`)} ·{' '}
                {course.assigned ? t('learning.course.assigned') : course.enrolledAt ? t('learning.course.selfEnrolled', { date: fmt.day(course.enrolledAt) }) : t('learning.enrollment.enrolled')}
              </p>
            </div>
            {teacher && (
              <ListGroup>
                <ListRow
                  leading={<Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />}
                  title={L(teacher.name)}
                  subtitle={L(teacher.title)}
                  trailing={
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-caption font-semibold text-cyan-ink">
                      <MessageCircle size={16} aria-hidden />
                      {t('learning.course.message')}
                    </span>
                  }
                  onClick={messageTeacher}
                />
              </ListGroup>
            )}
          </header>

          {/* Progress and the one primary action */}
          <Card className="space-y-4">
            <div className="flex items-center gap-4">
              <StatRing value={progress.percent} size={68} stroke={6} tone={completed ? 'success' : 'cyan'} label={t('learning.course.progressLabel', { percent: progress.percent })}>
                <span className="text-caption font-bold">{fmt.pct(progress.percent)}</span>
              </StatRing>
              <div className="min-w-0 flex-1">
                <p className="tnum text-heading font-bold text-ink">{t('common.lessonsProgress', { done: progress.done, total: progress.total })}</p>
                <p className="mt-0.5 text-caption text-ink3">
                  {completed
                    ? course.completedAt
                      ? t('learning.course.completedOn', { date: fmt.dateLong(course.completedAt) })
                      : t('common.status.course.completed')
                    : progress.status === 'notStarted'
                      ? t('learning.course.notStartedHint', { time: fmt.duration(remainingSec) })
                      : remainingSec > 0
                        ? t('learning.course.timeLeft', { time: fmt.duration(remainingSec) })
                        : t('learning.course.lessonsDoneHint')}
                </p>
              </div>
            </div>
            {next && (
              <div className="space-y-2">
                <p className="auto-dir line-clamp-2 text-caption font-medium text-ink2">{nextHint}</p>
                <Button
                  block
                  icon={next.type === 'assessment' ? ClipboardCheck : next.mode === 'review' ? RotateCcw : Play}
                  onClick={openNext}
                >
                  {nextLabel}
                </Button>
              </div>
            )}
            {completed && (
              <button
                type="button"
                onClick={() => navigate(`/learning/course/${course.id}/complete`)}
                className="press -mx-4 -mb-4 flex min-h-[48px] w-[calc(100%+2rem)] items-center gap-2 rounded-b-card border-t border-line px-4 text-start text-caption font-semibold text-cyan-ink active:bg-sunken"
              >
                <PartyPopper size={16} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{t('learning.course.viewSummary')}</span>
                <ChevronEnd size={16} className="text-cyan-ink" />
              </button>
            )}
          </Card>

          {grade.percent != null && (
            <ListGroup>
              <ListRow
                leading={<IconTile icon={GraduationCap} tone="cyan" />}
                title={t('learning.course.grade')}
                subtitle={t('learning.course.gradedItems', { count: grade.items })}
                trailing={
                  <span className="tnum shrink-0 text-heading font-bold text-ink">
                    {fmt.pct(grade.percent)}
                    {grade.letter && <span className="ms-1.5 text-caption font-semibold text-ink3">{grade.letter}</span>}
                  </span>
                }
                chevron
                onClick={() => navigate(`/progress/grades/course/${course.id}`)}
              />
            </ListGroup>
          )}

          {/* Units */}
          <section className="space-y-3">
            <SectionHeader title={t('learning.course.content')} count={units.length} />
            {units.length === 0 && <EmptyState title={t('learning.course.noContentTitle')} body={t('learning.course.noContentBody')} />}
            {units.map((unit, index) => {
              const open = toggled[unit.id] ?? unit.id === defaultOpenId;
              return (
                <UnitShell
                  key={unit.id}
                  index={index}
                  title={L(unit.title)}
                  open={open}
                  onToggle={() => setToggled((s) => ({ ...s, [unit.id]: !open }))}
                  subtitle={
                    unit.locked ? (
                      <span className="auto-dir text-warning-ink">{unit.gate ? t('learning.course.lockedBy', { quiz: L(unit.gate.title) }) : t('learning.course.lockedGeneric')}</span>
                    ) : (
                      <span className="tnum">{t('common.lessonsProgress', { done: unit.done, total: unit.lessons.length })}</span>
                    )
                  }
                  status={
                    unit.locked ? (
                      <Lock size={18} className="text-ink4" aria-hidden />
                    ) : unit.complete ? (
                      <>
                        <CheckCircle2 size={20} className="text-success" aria-hidden />
                        <span className="sr-only">{t('common.status.course.completed')}</span>
                      </>
                    ) : null
                  }
                >
                  {unit.locked && unit.gate && (
                    <button
                      type="button"
                      onClick={() => navigate(`/learning/assessment/${unit.gate!.id}`)}
                      className="press flex min-h-[48px] w-full items-center gap-2.5 bg-tint-amber px-4 py-2.5 text-start text-caption font-semibold text-warning-ink"
                    >
                      <ClipboardCheck size={16} aria-hidden />
                      <span className="auto-dir min-w-0 flex-1">{t('learning.course.openGate', { quiz: L(unit.gate.title) })}</span>
                      <ArrowRight size={16} aria-hidden className="rtl:-scale-x-100" />
                    </button>
                  )}
                  {unit.lessons.map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lesson} locked={unit.locked} current={next?.type === 'lesson' && next.mode !== 'review' && next.lesson.id === lesson.id} />
                  ))}
                  {unit.assessment && unit.assessmentState && <AssessmentRow assessment={unit.assessment} state={unit.assessmentState} />}
                </UnitShell>
              );
            })}
          </section>

          {/* Mock exam: full practice paper for this course */}
          {mock && (
            <section className="space-y-3">
              <SectionHeader title={t('learning.course.mock')} />
              <ListGroup>
                <ListRow
                  leading={<IconTile icon={ScrollText} tone={mockBest ? (mockBest.passed ? 'green' : 'red') : 'orange'} />}
                  title={L(mock.title)}
                  subtitle={
                    mockBest
                      ? t('learning.course.mockBest', { score: fmt.pct(mockBest.scorePercent ?? 0) })
                      : `${t('common.questionsCount', { count: mock.questions.length })} · ${fmt.duration(mock.timeLimitSec)} · ${t('learning.course.mockNoGrade')}`
                  }
                  chevron
                  onClick={() => navigate(`/learning/assessment/${mock.id}`)}
                />
              </ListGroup>
            </section>
          )}

          {/* Hands-on activity */}
          {handsOn && (
            <section className="space-y-3">
              <SectionHeader title={t('learning.course.handsOn')} />
              <Card onClick={() => navigate(`/learning/course/${course.id}/hands-on`)}>
                <span className="flex items-start gap-3">
                  <IconTile icon={FlaskConical} tone="orange" />
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block text-body font-semibold text-ink">{L(handsOn.title)}</span>
                    <span className="tnum mt-0.5 block text-caption text-ink3">
                      {t('common.minutesShort', { n: handsOn.estimatedMin })} · {t('learning.handsOn.stepsProgress', { done: handsOnDone, total: handsOn.steps.length })}
                    </span>
                  </span>
                  {handsOn.steps.length > 0 && handsOnDone === handsOn.steps.length ? (
                    <Badge tone="success" icon={Check}>
                      {t('learning.handsOn.doneBadge')}
                    </Badge>
                  ) : (
                    <ChevronEnd className="mt-2.5" />
                  )}
                </span>
                <ProgressBar
                  className="mt-3"
                  value={handsOn.steps.length ? (handsOnDone / handsOn.steps.length) * 100 : 0}
                  tone={handsOn.steps.length > 0 && handsOnDone === handsOn.steps.length ? 'success' : 'orange'}
                  label={t('learning.handsOn.progressLabel')}
                />
              </Card>
            </section>
          )}

          {/* Certificate */}
          {certificate && (
            <section className="space-y-3">
              <SectionHeader title={t('learning.course.certificate')} />
              <ListGroup>
                <ListRow
                  leading={<IconTile icon={Award} tone={certificate.status === 'earned' ? 'amber' : 'slate'} />}
                  title={L(certificate.title)}
                  subtitle={
                    certificate.status === 'earned'
                      ? certificate.issuedAt
                        ? t('learning.course.certIssued', { date: fmt.dateLong(certificate.issuedAt) })
                        : t('learning.course.certReady')
                      : certificate.status === 'inProgress'
                        ? t('learning.course.certProgress', { percent: certificate.progressPercent })
                        : t('learning.course.certLocked')
                  }
                  trailing={
                    <Badge tone={certificateTone[certificate.status]} icon={certificate.status === 'locked' ? Lock : certificate.status === 'earned' ? Check : undefined}>
                      {t(`common.status.certificate.${certificate.status}`)}
                    </Badge>
                  }
                  chevron
                  onClick={() => navigate(`/progress/certificates/${certificate.id}`)}
                />
              </ListGroup>
            </section>
          )}

          {/* About */}
          <section className="space-y-2">
            <SectionHeader title={t('learning.course.about')} />
            <p className={cn('auto-dir text-body text-ink2', !aboutOpen && 'line-clamp-3')}>{L(course.description)}</p>
            {aboutOpen && (
              <div className="animate-fade-in space-y-5 pt-2">
                {course.objectives.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-caption font-bold text-ink">{t('learning.preview.objectives')}</h3>
                    <ul className="space-y-2.5">
                      {course.objectives.map((o, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-tint-green text-success-ink">
                            <Check size={12} strokeWidth={3} aria-hidden />
                          </span>
                          <span className="auto-dir min-w-0 flex-1 text-body text-ink">{L(o)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <CourseFacts course={course} lessons={progress.total} />
              </div>
            )}
            <button
              type="button"
              aria-expanded={aboutOpen}
              onClick={() => setAboutOpen((v) => !v)}
              className="press -ms-2 inline-flex min-h-[44px] items-center px-2 text-caption font-semibold text-cyan-ink"
            >
              {t(aboutOpen ? 'common.showLess' : 'common.showMore')}
            </button>
          </section>
        </div>
      </StateSwitch>
    </Screen>
  );
}

function LessonRow({ lesson, locked, current }: { lesson: Lesson; locked: boolean; current: boolean }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const KindIcon = lessonKindIcon(lesson.kind);
  const remaining = Math.max(0, lesson.durationSec - lesson.positionSec);
  return (
    <button
      type="button"
      disabled={locked}
      aria-current={current ? 'step' : undefined}
      onClick={() => navigate(`/learning/lesson/${lesson.id}`)}
      className={cn('flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-start', !locked && 'press active:bg-sunken', current && 'bg-tint-blue')}
    >
      <IconTile icon={KindIcon} size={36} tone={locked ? 'slate' : lesson.status === 'inProgress' || current ? 'cyan' : 'slate'} />
      <span className="min-w-0 flex-1">
        <span className={cn('auto-dir block text-body', locked ? 'text-ink3' : 'text-ink', current ? 'font-semibold' : 'font-medium')}>{L(lesson.title)}</span>
        <span className="tnum mt-0.5 block text-caption text-ink3">
          {t(`common.lessonKind.${lesson.kind}`)} ·{' '}
          {!locked && lesson.status === 'inProgress' && remaining > 0 ? t('learning.courses.timeLeft', { time: fmt.duration(remaining) }) : fmt.duration(lesson.durationSec)}
        </span>
      </span>
      <LessonStatusIcon status={lesson.status} locked={locked} />
      <span className="sr-only">{t(`common.status.lesson.${locked ? 'locked' : lesson.status}`)}</span>
    </button>
  );
}

function AssessmentRow({ assessment, state }: { assessment: Assessment; state: AssessmentState }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const locked = state.status === 'locked';
  return (
    <button type="button" onClick={() => navigate(`/learning/assessment/${assessment.id}`)} className="press flex min-h-[72px] w-full items-center gap-3 bg-sunken px-4 py-3 text-start">
      <IconTile icon={ClipboardCheck} size={36} tone={locked ? 'slate' : 'orange'} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block text-body font-semibold text-ink">{L(assessment.title)}</span>
        <span className="tnum mt-0.5 block text-caption text-ink3">
          {t('learning.course.unitQuiz')} · {t('common.questionsCount', { count: assessment.questions.length })} · {fmt.duration(assessment.timeLimitSec)}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2">
          <AssessmentStatusBadge status={state.status} />
          {state.best?.scorePercent != null && <span className="tnum text-caption font-semibold text-ink2">{t('learning.course.bestScore', { score: fmt.pct(state.best.scorePercent) })}</span>}
          {state.status === 'scheduled' && assessment.scheduledAt && <span className="tnum text-caption text-ink3">{fmt.when(assessment.scheduledAt)}</span>}
        </span>
      </span>
      <ChevronEnd />
    </button>
  );
}
