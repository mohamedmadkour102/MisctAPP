import { useMemo } from 'react';
import { useNavigate, type RouteObject } from 'react-router-dom';
import {
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  FileCheck2,
  FileText,
  Flame,
  GraduationCap,
  Landmark,
  PlayCircle,
  Sparkles,
  UsersRound,
  Video,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  BottomSheet,
  BrandBar,
  Button,
  CourseCover,
  DeadlineCard,
  FeedbackCard,
  IconTile,
  LeaderRowView,
  ListGroup,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader,
  SessionCard,
  Skeleton,
  SkeletonCards,
  StatRing,
  StateSwitch,
  TimerPill,
  cn,
  useCountdown,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { isSameDay } from '@/lib/time';
import type { Activity, ActivityType, Attempt } from '@/data/types';
import { bridge } from '@/state/bridge';
import { useDb } from '@/state/db';
import { useContinueLearning, useLeaderboard, useOpenTasks, useOverallStats, useSessions } from '@/state/selectors';
import { YaraChat } from '@/features/yara/YaraChat';
import { useCommunitySummary } from '@/features/community/store';
import { AREA_META, SECTIONS } from '@/features/lifestyle/kit';
import { useLifestyleOverview } from '@/features/lifestyle/overview';

const activityIcon: Record<ActivityType, { icon: LucideIcon; tone: 'green' | 'cyan' | 'orange' | 'red' | 'slate' | 'amber' }> = {
  lessonCompleted: { icon: CheckCircle2, tone: 'green' },
  courseCompleted: { icon: GraduationCap, tone: 'green' },
  assessmentPassed: { icon: ClipboardCheck, tone: 'green' },
  assessmentFailed: { icon: XCircle, tone: 'red' },
  exerciseCompleted: { icon: BookOpenCheck, tone: 'cyan' },
  assignmentSubmitted: { icon: FileText, tone: 'orange' },
  assignmentGraded: { icon: FileCheck2, tone: 'cyan' },
  sessionAttended: { icon: Video, tone: 'cyan' },
  certificateEarned: { icon: Award, tone: 'amber' },
  courseEnrolled: { icon: Compass, tone: 'slate' },
  download: { icon: Download, tone: 'slate' },
  nationalExam: { icon: Landmark, tone: 'orange' },
};

function ActivityRow({ item, onOpen }: { item: Activity; onOpen: (link?: string) => void }) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  const meta = activityIcon[item.type];
  return (
    <ListRow
      leading={<IconTile icon={meta.icon} tone={meta.tone} size={36} />}
      title={`${t(`home.activity.${item.type}`)}: ${L(item.title)}`}
      subtitle={[L(item.subtitle), fmt.rel(item.at)].filter(Boolean).join(' · ')}
      trailing={item.xp ? <span className="tnum shrink-0 text-caption font-bold text-orange-ink">{t('common.xpGain', { n: item.xp })}</span> : undefined}
      onClick={item.link ? () => onOpen(item.link) : undefined}
    />
  );
}

/** A timed quiz that is under way — the most urgent thing on the screen. */
function AttemptBanner({ attempt }: { attempt: Attempt }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const assessment = useDb((s) => s.assessments[attempt.refId]);
  const left = useCountdown(attempt.expiresAt);
  if (!assessment) return null;
  const answered = Object.keys(attempt.answers).length;
  return (
    <section className="rounded-card bg-navy p-4 text-white">
      <div className="flex items-center gap-2">
        <span className="overline !text-white/70">{t(assessment.kind === 'mock' ? 'home.now.mockInProgress' : 'home.now.quizInProgress')}</span>
        {left != null && (
          <span className="ms-auto">
            <TimerPill seconds={left} onDark />
          </span>
        )}
      </div>
      <h2 className="auto-dir mt-2 text-heading font-bold">{L(assessment.title)}</h2>
      <p className="mt-0.5 text-caption text-white/70">{t('home.now.answered', { done: answered, total: assessment.questions.length })}</p>
      <Button className="mt-3" block onClick={() => navigate(`/learning/assessment/${assessment.id}/run`)}>
        {t('home.now.resumeQuiz')}
      </Button>
    </section>
  );
}

function NationalBanner({ title, deadline, answered, total, link }: { title: string; deadline: string; answered: number; total: number; link: string }) {
  const t = useT();
  const navigate = useNavigate();
  const left = useCountdown(deadline);
  return (
    <section className="rounded-card bg-navy p-4 text-white">
      <div className="flex items-center gap-2">
        <span className="overline !text-white/70">{t('home.now.examInProgress')}</span>
        {left != null && (
          <span className="ms-auto">
            <TimerPill seconds={left} onDark />
          </span>
        )}
      </div>
      <h2 className="auto-dir mt-2 text-heading font-bold">{title}</h2>
      <p className="mt-0.5 text-caption text-white/70">{t('home.now.answered', { done: answered, total })}</p>
      <Button className="mt-3" block onClick={() => navigate(link)}>
        {t('home.now.resumeExam')}
      </Button>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Skeleton className="h-40 w-full rounded-card" />
      <div className="flex gap-3 overflow-hidden">
        <Skeleton className="h-32 w-[232px] shrink-0 rounded-card" />
        <Skeleton className="h-32 w-[232px] shrink-0 rounded-card" />
      </div>
      <SkeletonCards count={2} />
    </div>
  );
}

/** H1 — answers three questions in order: what is urgent now, where did I stop, what is new. */
function Home() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('home');
  const yara = useDisclosure();
  const allActivity = useDisclosure();

  const learner = useDb((s) => s.learner);
  const courses = useDb((s) => s.courses);
  const teachers = useDb((s) => s.teachers);
  const attempts = useDb((s) => s.attempts);
  const feedback = useDb((s) => s.feedback);
  const activities = useDb((s) => s.activities);
  const cont = useContinueLearning();
  const tasks = useOpenTasks();
  const sessions = useSessions();
  const stats = useOverallStats();
  const board = useLeaderboard('all');
  const community = useCommunitySummary();
  const life = useLifestyleOverview();

  const liveNow = sessions.filter((s) => s.status === 'live');
  const laterToday = sessions.filter((s) => s.status === 'upcoming' && isSameDay(s.startsAt, new Date()));
  const running = Object.values(attempts).find((a) => a.status === 'inProgress' && a.kind === 'assessment');
  const national = useMemo(() => bridge.nationalSummary?.(), [activities]); // eslint-disable-line react-hooks/exhaustive-deps
  const latestFeedback = useMemo(() => [...feedback].sort((a, b) => Number(a.read) - Number(b.read) || (a.at < b.at ? 1 : -1)).slice(0, 2), [feedback]);
  const unreadFeedback = feedback.filter((f) => !f.read).length;
  const me = board.find((r) => r.isMe);
  const preview = me && me.rank > 3 ? [...board.slice(0, 3), me] : board.slice(0, 4);

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.greeting.morning' : hour < 18 ? 'home.greeting.afternoon' : 'home.greeting.evening', { name: L(learner.firstName) });
  const overdue = tasks.filter((x) => x.overdue).length;
  const headline = running || national?.activeAttempt
    ? t('home.headline.exam')
    : liveNow.length
      ? t('home.headline.live')
      : overdue
        ? t('home.headline.overdue', { count: overdue })
        : tasks.length
          ? t('home.headline.due', { count: tasks.length })
          : t('home.headline.clear');

  return (
    <div className="relative h-full">
      <Screen bar={<BrandBar />}>
        <StateSwitch {...screen} skeleton={<HomeSkeleton />}>
          {/* Greeting */}
          <header>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-display font-bold text-ink">{greeting}</h1>
              {stats.streak > 0 && (
                <button type="button" onClick={() => navigate('/progress/xp')} className="press mt-1 inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-tint-orange px-2.5 text-caption font-bold text-orange-ink" aria-label={t('home.streak', { count: stats.streak })}>
                  <Flame size={15} aria-hidden />
                  <span className="tnum">{stats.streak}</span>
                </button>
              )}
            </div>
            <p className="mt-1 text-body text-ink2">{headline}</p>
          </header>

          {/* 1 — What is urgent right now */}
          {running && <AttemptBanner attempt={running} />}
          {national?.activeAttempt && <NationalBanner title={L(national.activeAttempt.title)} deadline={national.activeAttempt.deadline} answered={national.activeAttempt.answered} total={national.activeAttempt.total} link={national.activeAttempt.link} />}
          {liveNow.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              course={courses[s.courseId]}
              teacher={teachers[s.teacherId]}
              onOpen={() => navigate(`/learning/live/${s.id}`)}
              action={
                <Button block variant="secondary" icon={Video} onClick={() => navigate(`/learning/live/${s.id}`, { state: { join: true } })}>
                  {t('home.joinNow')}
                </Button>
              }
            />
          ))}

          {/* 2 — Where did I stop */}
          <section className="space-y-3">
            <SectionHeader title={t('home.continue.title')} />
            {cont ? (
              <div className="overflow-hidden rounded-card border border-line bg-surface">
                <button type="button" onClick={() => navigate(`/learning/course/${cont.course.id}`)} className="press flex w-full gap-3 p-3.5 text-start active:bg-sunken">
                  <div className="w-[92px] shrink-0">
                    <CourseCover subject={cont.course.subject} />
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block truncate text-caption font-medium text-ink3">{L(cont.course.title)}</span>
                    <span className="auto-dir mt-0.5 line-clamp-2 text-heading font-bold text-ink">{L(cont.lesson.title)}</span>
                  </span>
                </button>
                <div className="px-3.5 pb-3.5">
                  <div className="mb-1.5 flex items-center justify-between text-micro font-semibold text-ink3">
                    <span>{t('common.lessonsProgress', { done: cont.progress.done, total: cont.progress.total })}</span>
                    <span className="tnum text-ink2">{cont.progress.percent}%</span>
                  </div>
                  <ProgressBar value={cont.progress.percent} />
                  <Button className="mt-3.5" block icon={PlayCircle} onClick={() => navigate(`/learning/lesson/${cont.lesson.id}`)}>
                    {cont.resume ? t('home.continue.resume', { time: fmt.clock(cont.lesson.positionSec) }) : t('home.continue.start')}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-card border border-line bg-surface p-4">
                <p className="text-heading font-bold text-ink">{t('home.continue.doneTitle')}</p>
                <p className="mt-1 text-caption text-ink3">{t('home.continue.doneBody')}</p>
                <Button className="mt-3" variant="outline" icon={Compass} onClick={() => navigate('/learning/explore')}>
                  {t('home.continue.explore')}
                </Button>
              </div>
            )}
          </section>

          {/* 3 — What do I owe */}
          <section className="space-y-3">
            <SectionHeader title={t('home.tasks.title')} count={tasks.length || undefined} action={tasks.length ? t('common.seeAll') : undefined} onAction={() => navigate('/learning/tasks')} />
            {tasks.length ? (
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                {tasks.slice(0, 6).map((task) => (
                  <DeadlineCard key={`${task.type}-${task.id}`} task={task} course={courses[task.courseId]} onClick={() => navigate(task.link)} />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-card bg-tint-green p-3.5 text-success-ink">
                <CheckCircle2 size={20} aria-hidden />
                <p className="text-caption font-semibold">{t('home.tasks.empty')}</p>
              </div>
            )}
          </section>

          {laterToday.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('home.today.title')} action={t('home.today.calendar')} onAction={() => navigate('/calendar')} />
              <ListGroup>
                {laterToday.map((s) => (
                  <ListRow
                    key={s.id}
                    leading={<IconTile icon={CalendarClock} tone="cyan" />}
                    title={L(s.title)}
                    subtitle={`${fmt.time(s.startsAt)} · ${t('common.minutesShort', { n: s.durationMin })} · ${L(teachers[s.teacherId]?.name)}`}
                    chevron
                    onClick={() => navigate(`/learning/live/${s.id}`)}
                  />
                ))}
              </ListGroup>
            </section>
          )}

          {/* Life at school beyond lessons */}
          <section className="space-y-3">
            <SectionHeader title={t('lifestyle.title')} count={life.waiting || undefined} action={t('lifestyle.home.open')} onAction={() => navigate('/lifestyle')} />
            <div className="grid grid-cols-3 gap-2 rounded-card border border-line bg-surface p-2">
              {SECTIONS.map((id) => {
                const meta = AREA_META[id];
                const badge = life.sections[id].badge;
                return (
                  <button key={id} type="button" onClick={() => navigate(meta.path)} className="press relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-ctl px-1 py-2 active:bg-sunken">
                    <IconTile icon={meta.icon} tone={meta.tone} size={44} />
                    <span className="text-caption font-semibold text-ink">{t(`lifestyle.section.${id}.name`)}</span>
                    {badge ? <span className="tnum absolute end-2 top-1.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-orange px-1 text-micro font-bold text-onaccent">{badge}</span> : null}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4 — What is new */}
          {latestFeedback.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('home.feedback.title')} count={unreadFeedback || undefined} action={t('common.seeAll')} onAction={() => navigate('/teachers/feedback')} />
              {latestFeedback.map((f) => (
                <FeedbackCard key={f.id} feedback={f} teacher={teachers[f.teacherId]} course={f.courseId ? courses[f.courseId] : undefined} onClick={() => navigate(`/teachers/feedback/${f.id}`)} />
              ))}
            </section>
          )}

          {/* Study groups and the student community */}
          <ListGroup>
            <ListRow
              leading={<IconTile icon={UsersRound} tone="cyan" />}
              title={t('home.community.title')}
              subtitle={
                community.invitations
                  ? t('home.community.invitations', { count: community.invitations })
                  : community.groups
                    ? t('home.community.groups', { count: community.groups })
                    : t('home.community.empty')
              }
              trailing={community.unread ? <span className="tnum grid h-6 min-w-[24px] shrink-0 place-items-center rounded-full bg-orange px-1.5 text-micro font-bold text-onaccent">{community.unread}</span> : undefined}
              chevron
              onClick={() => navigate('/community')}
            />
          </ListGroup>

          {/* Progress at a glance */}
          <section className="space-y-3">
            <SectionHeader title={t('home.progress.title')} action={t('home.progress.details')} onAction={() => navigate('/progress')} />
            <button type="button" onClick={() => navigate('/progress')} className="press grid w-full grid-cols-3 divide-x divide-line rounded-card border border-line bg-surface py-3.5 text-start active:bg-sunken rtl:divide-x-reverse">
              {[
                { value: stats.coursesTotal ? (stats.coursesCompleted / stats.coursesTotal) * 100 : 0, main: `${stats.coursesCompleted}/${stats.coursesTotal}`, label: t('home.progress.courses'), tone: 'orange' as const },
                { value: stats.progressPercent, main: `${stats.lessonsCompleted}/${stats.lessonsTotal}`, label: t('home.progress.lessons'), tone: 'cyan' as const },
                { value: stats.averageScore ?? 0, main: stats.averageScore != null ? `${stats.averageScore}%` : '–', label: t('home.progress.average'), tone: 'success' as const },
              ].map((x) => (
                <span key={x.label} className="flex flex-col items-center gap-2 px-2 text-center">
                  <StatRing value={x.value} tone={x.tone} size={46} />
                  <span>
                    <span className="tnum block text-body font-bold text-ink">{x.main}</span>
                    <span className="block text-micro font-medium text-ink3">{x.label}</span>
                  </span>
                </span>
              ))}
            </button>
          </section>

          {national?.available && (
            <ListGroup>
              <ListRow
                leading={<IconTile icon={Landmark} tone="navy" />}
                title={t('home.national.title')}
                subtitle={
                  national.attemptsCount
                    ? t('home.national.summary', { mastery: national.averageMastery ?? 0, count: national.attemptsCount })
                    : t('home.national.start', { count: national.examsAvailable })
                }
                chevron
                onClick={() => navigate('/national')}
              />
            </ListGroup>
          )}

          <section className="space-y-3">
            <SectionHeader title={t('home.recent.title')} action={activities.length > 4 ? t('common.seeAll') : undefined} onAction={allActivity.show} />
            {activities.length ? (
              <ListGroup>
                {activities.slice(0, 4).map((a) => (
                  <ActivityRow key={a.id} item={a} onOpen={(link) => link && navigate(link)} />
                ))}
              </ListGroup>
            ) : (
              <p className="rounded-card border border-dashed border-line2 p-4 text-center text-caption text-ink3">{t('home.recent.empty')}</p>
            )}
          </section>

          <section className="space-y-3">
            <SectionHeader title={t('home.leaderboard.title')} action={t('common.seeAll')} onAction={() => navigate('/progress/leaderboard')} />
            <ListGroup>
              {preview.map((row, i) => (
                <div key={row.id} className={cn(i === 3 && me && me.rank > 4 && 'border-t-2 border-dashed border-line2')}>
                  <LeaderRowView row={row} compact />
                </div>
              ))}
            </ListGroup>
          </section>

          <div className="h-10" />
        </StateSwitch>
      </Screen>

      <button type="button" onClick={yara.show} aria-label={t('yara.open')} className="press absolute bottom-4 end-4 z-10 grid h-14 w-14 place-items-center rounded-full bg-navy text-white shadow-float">
        <Sparkles size={24} aria-hidden />
      </button>

      <BottomSheet open={yara.open} onClose={yara.hide} title={t('yara.title')} subtitle={t('yara.subtitle')} tall padded={false}>
        <YaraChat context="global" />
      </BottomSheet>

      <BottomSheet open={allActivity.open} onClose={allActivity.hide} title={t('home.recent.title')} padded={false}>
        <div className="divide-y divide-line pb-4">
          {activities.slice(0, 30).map((a) => (
            <ActivityRow
              key={a.id}
              item={a}
              onOpen={(link) => {
                allActivity.hide();
                if (link) navigate(link);
              }}
            />
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export const homeRoutes: RouteObject[] = [{ path: '/home', element: <Home /> }];
