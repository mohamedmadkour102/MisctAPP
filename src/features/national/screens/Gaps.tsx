import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpenText, ClipboardList, Crosshair, Minus, TrendingDown, TrendingUp, Trophy, Zap } from 'lucide-react';
import { Badge, Button, ChevronEnd, EmptyState, NavBar, ProgressBar, Screen, SectionHeader, SkeletonCards, StateSwitch, StickyFooter, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { DIAGNOSTIC_ID, chapterById, examById, referenceByChapter, referenceById } from '../data';
import { GAP_THRESHOLD, PRACTICE_SIZE, type Gap, type PlanStep } from '../logic';
import { LevelBadge, StepDot, SubjectTile, useInsights } from '../ui';

function TrendBadge({ trend }: { trend: number | null }) {
  const t = useT();
  if (trend == null) return <Badge tone="neutral">{t('national.gaps.trendFirst')}</Badge>;
  if (trend > 0) return <Badge tone="success" icon={TrendingUp}>{t('national.gaps.trendUp', { n: trend })}</Badge>;
  if (trend < 0) return <Badge tone="danger" icon={TrendingDown}>{t('national.gaps.trendDown', { n: -trend })}</Badge>;
  return <Badge tone="neutral" icon={Minus}>{t('national.gaps.trendSame')}</Badge>;
}

function GapCard({ gap }: { gap: Gap }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const chapter = chapterById[gap.chapterId];
  const ref = referenceByChapter[gap.chapterId];
  return (
    <article className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <SubjectTile subject={gap.subjectId} />
        <div className="min-w-0 flex-1">
          <h3 className="auto-dir text-body font-semibold text-ink">{L(chapter.title)}</h3>
          <p className="tnum mt-0.5 text-caption text-ink3">
            {t(`common.subject.${gap.subjectId}`)} · {t('national.gaps.seen', { n: gap.seen })}
          </p>
        </div>
        <p className="tnum shrink-0 text-title font-bold text-danger-ink">{fmt.pct(gap.percent)}</p>
      </div>
      <ProgressBar className="mt-3" value={gap.percent} tone="danger" thick label={t('national.gaps.masteryOf', { chapter: L(chapter.title) })} />
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <LevelBadge percent={gap.percent} />
        <TrendBadge trend={gap.trend} />
        {gap.seen < 3 && <span className="text-micro text-ink3">{t('national.gaps.fewQuestions')}</span>}
      </div>
      <div className="mt-3.5 flex gap-2">
        <Button size="sm" variant="tonal" icon={Crosshair} className="min-w-0 flex-1" onClick={() => navigate(`/national/practice/${gap.chapterId}`)}>
          {t('national.gaps.practise')}
        </Button>
        {ref && (
          <Button size="sm" variant="outline" icon={BookOpenText} className="min-w-0 flex-1" onClick={() => navigate(`/national/references/${ref.id}`)}>
            {t('national.gaps.read')}
          </Button>
        )}
      </div>
    </article>
  );
}

function PlanRow({ step, n }: { step: PlanStep; n: number }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const chapter = step.chapterId ? chapterById[step.chapterId] : undefined;
  const ref = step.refId ? referenceById[step.refId] : undefined;
  const exam = step.examId ? examById[step.examId] : undefined;
  const title =
    step.kind === 'read' ? t('national.gaps.plan.read', { title: L(ref?.title) }) : step.kind === 'practice' ? t('national.gaps.plan.practice', { chapter: L(chapter?.title) }) : t(step.retake ? 'national.gaps.plan.retake' : 'national.gaps.plan.take', { exam: L(exam?.title) });
  const sub =
    step.kind === 'read'
      ? t('national.refs.minutes', { n: ref?.minutes ?? 0 })
      : step.kind === 'practice'
        ? t('national.gaps.plan.practiceSub', { n: PRACTICE_SIZE })
        : t('national.gaps.plan.examSub', { q: exam?.questionIds.length ?? 0, min: exam?.durationMin ?? 0 });
  return (
    <li>
      <button type="button" onClick={() => navigate(step.link)} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
        <StepDot n={n} done={step.done} />
        <span className="min-w-0 flex-1">
          <span className={`auto-dir block text-body font-medium ${step.done ? 'text-ink3' : 'text-ink'}`}>{title}</span>
          <span className="tnum mt-0.5 block text-caption text-ink3">{step.done ? t('national.gaps.plan.done') : sub}</span>
        </span>
        <ChevronEnd />
      </button>
    </li>
  );
}

export function KnowledgeGaps() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('national.gaps');
  const ins = useInsights();
  const noWork = ins.submitted.length === 0;
  const doneSteps = ins.plan.filter((s) => s.done).length;
  const nextStep = ins.plan.find((s) => !s.done);

  return (
    <Screen
      bar={<NavBar title={t('national.gaps.title')} fallback="/national" />}
      footer={
        !noWork && nextStep ? (
          <StickyFooter>
            <Button block iconEnd={ArrowRight} flipIcon onClick={() => navigate(nextStep.link)}>
              {t('national.gaps.continuePlan')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        {noWork ? (
          <EmptyState icon={ClipboardList} title={t('national.gaps.noWorkTitle')} body={t('national.gaps.noWorkBody')} actionLabel={t('national.gaps.noWorkAction')} onAction={() => navigate(`/national/exams/${DIAGNOSTIC_ID}`)} />
        ) : (
          <>
            {ins.gaps.length === 0 ? (
              <section className="flex flex-col items-center px-4 pt-4 text-center animate-pop-in">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-green text-success-ink">
                  <Trophy size={30} strokeWidth={1.75} aria-hidden />
                </span>
                <h2 className="mt-4 text-title font-bold text-ink">{t('national.gaps.noneTitle')}</h2>
                <p className="mt-1.5 max-w-[320px] text-body text-ink2">{t('national.gaps.noneBody', { n: GAP_THRESHOLD })}</p>
                <Button className="mt-5" icon={Zap} variant={nextStep ? 'outline' : 'primary'} onClick={() => navigate('/national/challenge')}>
                  {t('national.gaps.noneAction')}
                </Button>
              </section>
            ) : (
              <section>
                <p className="tnum text-display font-bold text-ink">{ins.gaps.length}</p>
                <p className="text-body font-semibold text-ink">{t('national.gaps.headline', { n: GAP_THRESHOLD })}</p>
                <p className="mt-1 text-caption text-ink3">{t('national.gaps.how')}</p>
              </section>
            )}

            {ins.plan.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title={t('national.gaps.planTitle')} />
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-caption">
                    <span className="text-ink3">{t('national.gaps.planHint')}</span>
                    <span className="tnum shrink-0 font-semibold text-ink2">{t('national.gaps.planProgress', { n: doneSteps, total: ins.plan.length })}</span>
                  </div>
                  <ProgressBar value={(doneSteps / ins.plan.length) * 100} tone="success" label={t('national.gaps.planTitle')} />
                </div>
                <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {ins.plan.map((s, i) => (
                    <PlanRow key={s.id} step={s} n={i + 1} />
                  ))}
                </ol>
              </section>
            )}

            {ins.gaps.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title={t('national.gaps.listTitle')} count={ins.gaps.length} />
                {ins.gaps.map((g) => (
                  <GapCard key={g.chapterId} gap={g} />
                ))}
              </section>
            )}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}
