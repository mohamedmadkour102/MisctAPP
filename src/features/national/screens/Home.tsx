import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, BookOpenText, ClipboardList, Compass, Crosshair, GraduationCap, History, MessagesSquare, Target, Zap, type LucideIcon } from 'lucide-react';
import { Avatar, Button, Card, ChevronEnd, IconButton, IconTile, LineChart, ListGroup, ListRow, NavBar, RestrictedState, Screen, SectionHeader, SkeletonDetail, StateSwitch, useScreenState } from '@/components';
import { useL, useT, useFmt } from '@/i18n';
import { useDb } from '@/state/db';
import { DIAGNOSTIC_ID, examById, majorById, references } from '../data';
import { CHALLENGE_SECONDS, CHALLENGE_SIZE, examsForTrack } from '../logic';
import { useNational } from '../store';
import { NudgeCard, ResumeBanner, Stat, StatStrip, StepDot, sortNudges, useInsights } from '../ui';

const stepIcon: Record<string, LucideIcon> = { diagnostic: Compass, read: BookOpenText, practice: Crosshair, exam: ClipboardList, challenge: Zap, resume: ClipboardList };

export function NationalHome() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('national.home');
  const learner = useDb((s) => s.learner);
  const profile = useNational((s) => s.profile);
  const nudges = useNational((s) => s.nudges);
  const threads = useNational((s) => s.threads);
  const refs = useNational((s) => s.refs);
  const ins = useInsights();

  const unreadNudges = nudges.filter((n) => !n.read).length;
  const unreadThreads = threads.reduce((n, th) => n + th.unread, 0);
  const available = examsForTrack(profile.track);
  const taken = new Set(ins.examWork.map((a) => a.examId)).size;
  const readCount = references.filter((r) => refs[r.id]?.read).length;
  const last = ins.examWork[ins.examWork.length - 1];
  const target = profile.targetMajorId ? majorById[profile.targetMajorId] : undefined;
  const targetMatch = target ? ins.guidance.matches.find((x) => x.major.id === target.id) : undefined;
  const isNew = ins.examWork.length === 0 && !ins.active;
  const shownNudges = sortNudges(nudges).slice(0, unreadNudges > 0 ? Math.min(3, unreadNudges) : 1);
  const NextIcon = stepIcon[ins.next.kind] ?? Compass;

  const entries: { icon: LucideIcon; tone: 'cyan' | 'orange' | 'green' | 'blue' | 'slate' | 'amber' | 'navy'; title: string; sub: string; to: string; badge?: number }[] = [
    { icon: ClipboardList, tone: 'navy', title: t('national.exams.title'), sub: t('national.home.examsSub', { taken, total: available.length }), to: '/national/exams' },
    { icon: Crosshair, tone: 'orange', title: t('national.gaps.title'), sub: isNew ? t('national.home.gapsNew') : ins.gaps.length ? t('national.home.gapsSub', { n: ins.gaps.length }) : t('national.home.gapsNone'), to: '/national/gaps' },
    { icon: BookOpenText, tone: 'cyan', title: t('national.refs.title'), sub: t('national.home.refsSub', { n: readCount, total: references.length }), to: '/national/references' },
    {
      icon: GraduationCap,
      tone: 'green',
      title: t('national.guidance.title'),
      sub: target ? (ins.guidance.eligible && targetMatch ? t('national.home.guidanceTarget', { major: L(target.title), n: targetMatch.match }) : t('national.home.guidanceTargetOnly', { major: L(target.title) })) : t('national.home.guidanceNone'),
      to: '/national/guidance',
    },
    { icon: MessagesSquare, tone: 'blue', title: t('national.threads.title'), sub: threads.length ? t('national.home.threadsSub', { n: threads.length }) : t('national.home.threadsNone'), to: '/national/threads', badge: unreadThreads },
    { icon: Zap, tone: 'amber', title: t('national.challenge.title'), sub: t('national.home.challengeSub', { n: CHALLENGE_SIZE, min: CHALLENGE_SECONDS / 60 }), to: '/national/challenge' },
    { icon: History, tone: 'slate', title: t('national.history.title'), sub: ins.submitted.length ? t('national.home.historySub', { n: ins.submitted.length }) : t('national.home.historyNone'), to: '/national/history' },
  ];

  return (
    <Screen
      bar={
        <NavBar
          title={t('national.title')}
          fallback="/home"
          actions={<IconButton icon={Bell} label={t('national.nudges.title')} badge={unreadNudges} onClick={() => navigate('/national/nudges')} />}
        />
      }
    >
      <StateSwitch
        {...screen}
        skeleton={<SkeletonDetail />}
        restricted={<RestrictedState title={t('national.restricted.title')} body={t('national.restricted.body')} actionLabel={t('national.restricted.action')} onAction={() => navigate('/home')} />}
      >
        {/* Who is preparing, for what */}
        <button type="button" onClick={() => navigate('/national/profile')} className="press flex w-full items-center gap-3 text-start">
          <Avatar name={L(learner.name)} avatar={learner.avatar} size={44} tone="orange" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-heading font-bold text-ink">{L(learner.name)}</span>
            <span className="block truncate text-caption text-ink3">
              {t('national.gradeN', { n: profile.grade })} · {t(`national.track.${profile.track}`)}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-caption font-medium text-cyan-ink">
              <Target size={13} aria-hidden />
              <span className="truncate">{target ? t('national.home.target', { major: L(target.title) }) : t('national.home.setTarget')}</span>
            </span>
          </span>
          <ChevronEnd />
        </button>

        {ins.active && <ResumeBanner attempt={ins.active} />}

        {isNew ? (
          <>
            <section className="rounded-card border border-line bg-surface p-4">
              <h2 className="text-title font-bold text-ink">{t('national.onboarding.title')}</h2>
              <p className="mt-1.5 text-body text-ink2">{t('national.onboarding.body')}</p>
              <ol className="mt-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex items-start gap-3">
                    <StepDot n={n} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold text-ink">{t(`national.onboarding.step${n}.title`)}</span>
                      <span className="block text-caption text-ink3">{t(`national.onboarding.step${n}.body`)}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Button block className="mt-5" iconEnd={ArrowRight} flipIcon onClick={() => navigate(`/national/exams/${DIAGNOSTIC_ID}`)}>
                {t('national.onboarding.start')}
              </Button>
              <p className="tnum mt-2 text-center text-caption text-ink3">
                {t('national.onboarding.meta', { q: examById[DIAGNOSTIC_ID].questionIds.length, min: examById[DIAGNOSTIC_ID].durationMin })}
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="space-y-3">
              <SectionHeader title={t('national.home.readiness')} />
              <StatStrip>
                <Stat value={ins.mastery.average != null ? fmt.pct(ins.mastery.average) : '—'} label={t('national.home.avgMastery')} />
                <Stat value={ins.examWork.length} label={t('national.home.examsTaken')} />
                <Stat value={last?.result ? fmt.pct(last.result.percent) : '—'} label={t('national.home.lastScore')} tone={last?.result ? (last.result.passed ? 'success' : 'danger') : 'default'} />
              </StatStrip>
              {ins.examWork.length >= 2 && (
                <Card>
                  <h3 className="text-caption font-semibold text-ink2">{t('national.home.trend')}</h3>
                  <LineChart
                    className="mt-2"
                    height={132}
                    threshold={60}
                    thresholdLabel={t('national.home.trendPass')}
                    data={ins.examWork.map((a) => ({ label: `${L(examById[a.examId ?? '']?.title)} · ${fmt.day(a.submittedAt!)}`, value: a.result!.percent }))}
                  />
                </Card>
              )}
            </section>

            {!ins.active && (
              <section className="flex items-center gap-3 rounded-card bg-tint-cyan p-4">
                <IconTile icon={NextIcon} tone="navy" />
                <div className="min-w-0 flex-1">
                  <p className="text-micro font-bold uppercase tracking-wide text-cyan-ink rtl:tracking-normal">{t('national.home.nextStep')}</p>
                  <p className="auto-dir text-body font-semibold text-ink">{L(ins.next.text)}</p>
                </div>
                <Button size="sm" onClick={() => navigate(ins.next.link)}>
                  {t('national.home.go')}
                </Button>
              </section>
            )}
          </>
        )}

        {shownNudges.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('national.home.nudges')} count={unreadNudges || undefined} action={nudges.length > shownNudges.length ? t('common.seeAll') : undefined} onAction={() => navigate('/national/nudges')} />
            {shownNudges.map((n) => (
              <NudgeCard key={n.id} state={n} />
            ))}
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('national.home.explore')} />
          <ListGroup>
            {entries.map((e) => (
              <ListRow
                key={e.to}
                leading={<IconTile icon={e.icon} tone={e.tone} />}
                title={e.title}
                subtitle={e.sub}
                trailing={e.badge ? <span className="tnum grid h-5 min-w-[20px] place-items-center rounded-full bg-orange px-1.5 text-micro font-bold text-onaccent">{e.badge}</span> : undefined}
                chevron
                onClick={() => navigate(e.to)}
              />
            ))}
          </ListGroup>
        </section>
      </StateSwitch>
    </Screen>
  );
}
