import { useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, ClipboardCheck, Hourglass, KeyRound, Lock, SearchX } from 'lucide-react';
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  CourseCover,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  TextArea,
  useAction,
  useBack,
  useDisclosure,
  useScreenState,
} from '@/components';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { enrollCourse, requestCourseAccess } from '@/state/actions';
import { useDb } from '@/state/db';
import { CourseFacts, EnrollmentBadge, SuccessMark, UnitShell, lessonKindIcon } from './shared';

const MESSAGE_MAX = 280;

/** L12 — preview of a catalogue course, with the enrolment action that fits its access mode. */
export function CoursePreviewScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { courseId = '' } = useParams();
  const db = useDb();
  const course = db.courses[courseId];
  const screen = useScreenState('learning.preview');
  const goBack = useBack('/learning/explore');
  const sheet = useDisclosure();
  const [message, setMessage] = useState('');
  const [openUnits, setOpenUnits] = useState<Record<ID, boolean>>({});
  /** Set when the learner enrols on this screen, so the success state shows instead of the redirect. */
  const enrolledHere = useRef<ID | null>(null);

  const enroll = useAction(() => {
    enrolledHere.current = courseId;
    enrollCourse(courseId);
    return true;
  });
  const request = useAction(
    () => {
      requestCourseAccess(courseId, message.trim() || undefined);
      return true;
    },
    { success: t('learning.preview.requestSent') },
  );

  const units = useMemo(
    () =>
      (course?.chapters ?? []).map((ch) => ({
        chapter: ch,
        lessons: ch.lessonIds.map((id) => db.lessons[id]).filter(Boolean),
        assessment: ch.assessmentId ? db.assessments[ch.assessmentId] : undefined,
      })),
    [course, db],
  );

  if (!course) {
    return (
      <Screen bar={<NavBar title={t('learning.preview.title')} fallback="/learning/explore" />}>
        <EmptyState
          icon={SearchX}
          title={t('learning.notFound.title')}
          body={t('learning.notFound.body')}
          actionLabel={t('learning.notFound.toCatalogue')}
          onAction={() => navigate('/learning/explore', { replace: true })}
        />
      </Screen>
    );
  }

  const teacher = db.teachers[course.teacherId];
  const lessons = units.flatMap((u) => u.lessons);
  const durationSec = lessons.reduce((n, l) => n + l.durationSec, 0);

  if (course.enrollment === 'enrolled') {
    if (enrolledHere.current !== course.id) return <Navigate to={`/learning/course/${course.id}`} replace />;
    const first = lessons[0];
    const FirstIcon = first ? lessonKindIcon(first.kind) : undefined;
    return (
      <Screen
        bar={<NavBar title={t('learning.preview.title')} fallback="/learning/explore" />}
        footer={
          <StickyFooter>
            <div className="space-y-1">
              <Button block iconEnd={ArrowRight} flipIcon onClick={() => navigate(`/learning/course/${course.id}`, { replace: true })}>
                {t('learning.preview.startLearning')}
              </Button>
              <Button block variant="ghost" onClick={goBack}>
                {t('learning.preview.exploreMore')}
              </Button>
            </div>
          </StickyFooter>
        }
      >
        <div className="flex flex-col items-center pt-6 text-center" role="status">
          <SuccessMark />
          <h2 className="mt-5 text-title font-bold text-ink">{t('learning.preview.enrolledTitle')}</h2>
          <p className="auto-dir mt-1 text-body font-semibold text-ink2">{L(course.title)}</p>
          <p className="mt-2 max-w-[300px] text-caption text-ink3">{t('learning.preview.enrolledBody')}</p>
        </div>
        {first && FirstIcon && (
          <section className="space-y-3">
            <SectionHeader title={t('learning.preview.firstLesson')} />
            <ListGroup>
              <ListRow
                leading={<IconTile icon={FirstIcon} tone="cyan" />}
                title={L(first.title)}
                subtitle={`${t(`common.lessonKind.${first.kind}`)} · ${fmt.duration(first.durationSec)}`}
                chevron
                onClick={() => navigate(`/learning/lesson/${first.id}`)}
              />
            </ListGroup>
          </section>
        )}
      </Screen>
    );
  }

  const state = course.enrollment;
  const sendRequest = async () => {
    const ok = await request.run();
    if (ok) {
      sheet.hide();
      setMessage('');
    }
  };

  const footer =
    screen.state === 'ready' ? (
      <StickyFooter>
        {state === 'available' && (
          <Button block loading={enroll.pending} onClick={() => enroll.run()}>
            {t('learning.preview.enroll')}
          </Button>
        )}
        {state === 'requestable' && (
          <Button block icon={KeyRound} onClick={sheet.show}>
            {t('learning.preview.request')}
          </Button>
        )}
        {state === 'pending' && (
          <Button block disabled icon={Hourglass}>
            {t('learning.preview.awaiting')}
          </Button>
        )}
      </StickyFooter>
    ) : undefined;

  return (
    <Screen padded={false} bar={<NavBar title={t('learning.preview.title')} fallback="/learning/explore" />} footer={footer}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="p-4">
            <SkeletonDetail />
          </div>
        }
      >
        <CourseCover subject={course.subject} rounded={false} />
        <div className="space-y-6 px-4 pb-8 pt-4">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <EnrollmentBadge state={state} />
              <Badge>{t(`common.category.${course.category}`)}</Badge>
            </div>
            <div>
              <h2 className="auto-dir text-title font-bold text-ink">{L(course.title)}</h2>
              <p className="mt-1 text-caption text-ink3">
                <span dir="ltr">{course.code}</span> · {t(`common.subject.${course.subject}`)}
              </p>
            </div>
            {teacher && (
              <div className="flex items-center gap-3">
                <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-body font-medium text-ink">{L(teacher.name)}</p>
                  <p className="truncate text-caption text-ink3">{L(teacher.title)}</p>
                </div>
              </div>
            )}
          </header>

          {state === 'pending' && (
            <Notice tone="warning" icon={Hourglass} title={t('learning.preview.pendingTitle')}>
              {course.requestedAt ? t('learning.preview.pendingBody', { date: fmt.dateLong(course.requestedAt) }) : t('learning.preview.pendingBodyNoDate')}
            </Notice>
          )}
          {state === 'requestable' && (
            <Notice tone="info" icon={KeyRound} title={t('learning.preview.requestableTitle')}>
              {t('learning.preview.requestableBody')}
            </Notice>
          )}

          <CourseFacts course={course} lessons={lessons.length} />

          <section className="space-y-2">
            <SectionHeader title={t('learning.preview.about')} />
            <p className="auto-dir text-body text-ink2">{L(course.description)}</p>
          </section>

          {course.objectives.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('learning.preview.objectives')} />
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
            </section>
          )}

          {units.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('learning.preview.outline')} />
              <p className="tnum text-caption text-ink3">
                {[t('learning.unitsCount', { count: units.length }), t('common.lessonsCount', { count: lessons.length }), fmt.duration(durationSec)].join(' · ')}
              </p>
              {units.map(({ chapter, lessons: unitLessons, assessment }, index) => {
                const open = openUnits[chapter.id] ?? index === 0;
                return (
                  <UnitShell
                    key={chapter.id}
                    index={index}
                    title={L(chapter.title)}
                    subtitle={<span className="tnum">{t('common.lessonsCount', { count: unitLessons.length })}</span>}
                    open={open}
                    onToggle={() => setOpenUnits((s) => ({ ...s, [chapter.id]: !open }))}
                  >
                    {unitLessons.map((lesson) => {
                      const KindIcon = lessonKindIcon(lesson.kind);
                      return (
                        <div key={lesson.id} className="flex min-h-[52px] items-center gap-3 px-4 py-2.5">
                          <KindIcon size={18} className="text-ink3" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="auto-dir block text-body text-ink">{L(lesson.title)}</span>
                            <span className="tnum block text-caption text-ink3">
                              {t(`common.lessonKind.${lesson.kind}`)} · {fmt.duration(lesson.durationSec)}
                            </span>
                          </span>
                          <Lock size={16} className="text-ink4" aria-hidden />
                          <span className="sr-only">{t('learning.preview.lockedUntilEnrolled')}</span>
                        </div>
                      );
                    })}
                    {assessment && (
                      <div className="flex min-h-[52px] items-center gap-3 bg-sunken px-4 py-2.5">
                        <ClipboardCheck size={18} className="text-orange-ink" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="auto-dir block text-body font-medium text-ink">{L(assessment.title)}</span>
                          <span className="tnum block text-caption text-ink3">
                            {t('learning.course.unitQuiz')} · {t('common.questionsCount', { count: assessment.questions.length })}
                          </span>
                        </span>
                        <Lock size={16} className="text-ink4" aria-hidden />
                        <span className="sr-only">{t('learning.preview.lockedUntilEnrolled')}</span>
                      </div>
                    )}
                  </UnitShell>
                );
              })}
            </section>
          )}
        </div>
      </StateSwitch>

      <BottomSheet
        open={sheet.open && state === 'requestable'}
        onClose={sheet.hide}
        title={t('learning.preview.requestTitle')}
        subtitle={L(course.title)}
        footer={
          <Button block loading={request.pending} onClick={sendRequest}>
            {t('learning.preview.sendRequest')}
          </Button>
        }
      >
        <div className="space-y-4">
          <p className="text-body text-ink2">{t('learning.preview.requestBody')}</p>
          <TextArea
            label={t('learning.preview.messageLabel')}
            optional={t('common.optional')}
            placeholder={t('learning.preview.messagePlaceholder')}
            value={message}
            maxLength={MESSAGE_MAX}
            rows={4}
            hint={t('learning.preview.messageCount', { n: message.length, max: MESSAGE_MAX })}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
      </BottomSheet>
    </Screen>
  );
}
