import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, ClipboardList, Sparkles, TimerOff, TrendingDown, TrendingUp, Trophy, Minus } from 'lucide-react';
import { Badge, Button, EmptyState, IconTile, NavBar, Notice, Screen, SectionHeader, SkeletonDetail, StateSwitch, StickyFooter, useScreenState } from '@/components';
import { useFmt, useL, useT, type TFn } from '@/i18n';
import type { LText } from '@/data/types';
import { chapterById, standardById, type NAttempt } from '../data';
import { GAP_THRESHOLD, attemptTitle, beatsChallenge, challengeBest, computeMastery, levelOf } from '../logic';
import { startPractice, useNational } from '../store';
import { LevelBadge, MasteryMeter, PassBadge, Stat, StatStrip, useInsights } from '../ui';

/**
 * Rule-based study advice. It is composed from the figures of this attempt only — the weakest and
 * strongest chapters, hints, time and blanks — and is labelled as generated on screen.
 */
function yaraSummary(a: NAttempt, t: TFn, L: (x: LText) => string): string {
  const r = a.result!;
  const name = (id: string) => L(chapterById[id].title);
  const lines: string[] = [];
  lines.push(t(r.percent >= 85 ? 'national.yara.openExcellent' : r.percent >= 70 ? 'national.yara.openGood' : r.passed ? 'national.yara.openPass' : 'national.yara.openBelow', { n: r.percent }));
  const strongest = [...r.byChapter].sort((x, y) => y.percent - x.percent)[0];
  if (strongest && strongest.percent >= GAP_THRESHOLD && r.byChapter.length > 1) lines.push(t('national.yara.strongest', { chapter: name(strongest.id), n: strongest.percent }));
  const weak = r.byChapter.filter((c) => c.percent < GAP_THRESHOLD).slice(0, 2);
  if (weak.length === 2) lines.push(t('national.yara.weakTwo', { a: name(weak[0].id), an: weak[0].percent, b: name(weak[1].id), bn: weak[1].percent }));
  else if (weak.length === 1) lines.push(t('national.yara.weakOne', { a: name(weak[0].id), an: weak[0].percent }));
  else lines.push(t('national.yara.noWeak', { n: GAP_THRESHOLD }));
  if (weak.length) lines.push(t('national.yara.advice'));
  if (r.answered < r.total) lines.push(t('national.yara.blanks', { n: r.total - r.answered }));
  if (a.autoSubmitted) lines.push(t('national.yara.timeout'));
  else if (a.deadline && r.durationSec < (new Date(a.deadline).getTime() - new Date(a.startedAt).getTime()) / 2000 && r.percent < 70) lines.push(t('national.yara.rushed'));
  if (r.hintsUsed >= 3) lines.push(t('national.yara.hints', { n: r.hintsUsed }));
  return lines.join(' ');
}

export function AttemptResult() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { attemptId = '' } = useParams();
  const screen = useScreenState('national.result');
  const attempt = useNational((s) => s.attempts[attemptId]);
  const ins = useInsights();

  const chapterChange = useMemo(() => {
    if (!attempt?.submittedAt || attempt.mode !== 'practice' || !attempt.chapterId) return undefined;
    const before = computeMastery(ins.submitted.filter((a) => a.submittedAt! < attempt.submittedAt!)).chapters[attempt.chapterId]?.percent;
    const after = computeMastery(ins.submitted.filter((a) => a.submittedAt! <= attempt.submittedAt!)).chapters[attempt.chapterId]?.percent;
    return after == null ? undefined : { before, after };
  }, [attempt, ins.submitted]);

  if (!attempt) {
    return (
      <Screen bar={<NavBar title={t('national.result.title')} fallback="/national/history" />}>
        <EmptyState icon={ClipboardList} title={t('national.runner.missingTitle')} body={t('national.runner.missingBody')} actionLabel={t('national.exam.backToExams')} onAction={() => navigate('/national/exams', { replace: true })} />
      </Screen>
    );
  }
  if (attempt.status !== 'submitted' || !attempt.result) return <Navigate to={`/national/attempt/${attempt.id}`} replace />;

  const r = attempt.result;
  const title = L(attemptTitle(attempt));
  const weakHere = r.byChapter.filter((c) => c.percent < GAP_THRESHOLD);
  const reviewLink = `/national/attempt/${attempt.id}/review`;

  // The attempt on the same exam submitted just before this one.
  const previous = attempt.mode === 'exam' ? [...ins.examWork].reverse().find((a) => a.examId === attempt.examId && a.submittedAt! < attempt.submittedAt!) : undefined;
  const delta = previous ? r.percent - previous.result!.percent : undefined;
  const best = attempt.mode === 'challenge' && attempt.examId ? challengeBest(ins.submitted, attempt.examId, attempt.id) : undefined;
  const isBest = attempt.mode === 'challenge' && beatsChallenge(attempt, best);
  const planStep = attempt.mode === 'practice' ? ins.plan.find((s) => s.kind === 'practice' && s.chapterId === attempt.chapterId) : undefined;

  const practiseAgain = () => {
    if (attempt.chapterId && startPractice(attempt.chapterId)) navigate(`/national/practice/${attempt.chapterId}`);
  };

  const footer =
    attempt.mode === 'exam' ? (
      <StickyFooter>
        <div className="flex gap-2.5">
          <Button variant="outline" className="min-w-0 flex-1" onClick={() => navigate(reviewLink)}>
            {t('national.result.review')}
          </Button>
          <Button className="min-w-0 flex-1" onClick={() => navigate('/national/gaps')}>
            {t('national.result.practiseGaps')}
          </Button>
        </div>
      </StickyFooter>
    ) : attempt.mode === 'practice' ? (
      <StickyFooter>
        <div className="flex gap-2.5">
          <Button variant="outline" className="min-w-0 flex-1" onClick={practiseAgain}>
            {t('national.result.practiseAgain')}
          </Button>
          <Button className="min-w-0 flex-1" onClick={() => navigate('/national/gaps')}>
            {t('national.result.backToGaps')}
          </Button>
        </div>
      </StickyFooter>
    ) : (
      <StickyFooter>
        <div className="flex gap-2.5">
          <Button variant="outline" className="min-w-0 flex-1" onClick={() => navigate(reviewLink)}>
            {t('national.result.review')}
          </Button>
          <Button className="min-w-0 flex-1" onClick={() => navigate('/national/challenge')}>
            {t('national.result.newChallenge')}
          </Button>
        </div>
      </StickyFooter>
    );

  return (
    <Screen bar={<NavBar title={t(`national.result.titleMode.${attempt.mode}`)} fallback={attempt.mode === 'exam' ? '/national/exams' : attempt.mode === 'practice' ? '/national/gaps' : '/national/challenge'} />} footer={footer}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {/* Score */}
        <section className="text-center">
          <p className="auto-dir text-caption font-semibold text-ink3">{title}</p>
          <p className="tnum mt-2 text-hero font-bold text-ink">{attempt.mode === 'challenge' ? `${r.correct}/${r.total}` : fmt.pct(r.percent)}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {attempt.mode === 'exam' ? <PassBadge passed={r.passed} /> : attempt.mode === 'practice' ? <LevelBadge percent={r.percent} /> : isBest ? <Badge tone="brand" icon={Trophy}>{t('national.result.newBest')}</Badge> : null}
            {attempt.autoSubmitted && (
              <Badge tone="warning" icon={TimerOff}>
                {t('national.result.autoBadge')}
              </Badge>
            )}
          </div>
          <p className="tnum mt-2.5 text-caption text-ink2">
            {t('national.correctOf', { n: r.correct, total: r.total })}
            {attempt.mode === 'exam' && <> · {t('national.passMarkN', { n: r.passMark })}</>}
          </p>
          <p className="mt-0.5 text-caption text-ink3">{fmt.when(attempt.submittedAt!)}</p>
        </section>

        <StatStrip>
          <Stat value={fmt.clock(r.durationSec)} label={t('national.result.time')} />
          <Stat value={r.hintsUsed} label={t('national.result.hints')} />
          <Stat value={t('common.xpGain', { n: r.xp })} label={t('national.result.xp')} />
        </StatStrip>

        {attempt.autoSubmitted && <Notice tone="warning" icon={TimerOff} title={t('national.result.autoTitle')}>{t('national.result.autoBody', { n: r.total - r.answered })}</Notice>}

        {/* Exam: comparison with the previous attempt on the same exam */}
        {attempt.mode === 'exam' && (
          <section className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
            <IconTile icon={delta == null ? ClipboardList : delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus} tone={delta == null ? 'slate' : delta > 0 ? 'green' : delta < 0 ? 'red' : 'slate'} />
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold text-ink">
                {delta == null ? t('national.result.firstAttempt') : delta > 0 ? t('national.result.up', { n: delta }) : delta < 0 ? t('national.result.down', { n: -delta }) : t('national.result.same')}
              </p>
              <p className="tnum text-caption text-ink3">
                {previous ? t('national.result.previous', { n: previous.result!.percent, when: fmt.day(previous.submittedAt!) }) : t('national.result.firstAttemptBody')}
              </p>
            </div>
          </section>
        )}

        {/* Practice: what it did to the chapter */}
        {attempt.mode === 'practice' && chapterChange && attempt.chapterId && (
          <section className="space-y-3">
            <SectionHeader title={t('national.result.chapterMastery')} />
            <div className="rounded-card border border-line bg-surface p-4">
              <p className="auto-dir text-body font-semibold text-ink">{L(chapterById[attempt.chapterId].title)}</p>
              <div className="tnum mt-2 flex items-center gap-3">
                {chapterChange.before != null && (
                  <>
                    <span className="text-title font-bold text-ink3">{fmt.pct(chapterChange.before)}</span>
                    <ArrowRight size={18} className="text-ink4 rtl:-scale-x-100" aria-hidden />
                  </>
                )}
                <span className="text-title font-bold text-ink">{fmt.pct(chapterChange.after)}</span>
                <LevelBadge percent={chapterChange.after} />
              </div>
              <p className="mt-2 text-caption text-ink3">{t('national.result.practiceWeight')}</p>
            </div>
            {chapterChange.before != null && levelOf(chapterChange.before) === 'weak' && levelOf(chapterChange.after) !== 'weak' && <Notice tone="success" icon={Trophy} title={t('national.result.gapClosedTitle')}>{t('national.result.gapClosedBody')}</Notice>}
            {planStep?.done && <Notice tone="info">{t('national.result.planTicked')}</Notice>}
          </section>
        )}

        {/* Challenge: against the personal best */}
        {attempt.mode === 'challenge' && (
          <section className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
            <IconTile icon={Trophy} tone={isBest ? 'orange' : 'slate'} />
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold text-ink">{isBest ? (best ? t('national.result.bestBeaten') : t('national.result.bestFirst')) : t('national.result.bestKept')}</p>
              <p className="tnum text-caption text-ink3">
                {best ? t('national.result.bestWas', { n: best.result!.correct, total: best.result!.total, time: fmt.clock(best.result!.durationSec) }) : t('national.result.bestFirstBody')}
              </p>
            </div>
          </section>
        )}

        {/* Exam: generated study advice */}
        {attempt.mode === 'exam' && (
          <section className="rounded-card bg-tint-blue p-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-cyan-ink" aria-hidden />
              <h2 className="text-body font-bold text-ink">{t('national.yara.title')}</h2>
              <Badge tone="info" className="ms-auto">
                {t('national.yara.badge')}
              </Badge>
            </div>
            <p className="auto-dir mt-2.5 text-body leading-relaxed text-ink">{yaraSummary(attempt, t, L)}</p>
            <p className="mt-2.5 text-micro text-ink3">{t('national.yara.note')}</p>
          </section>
        )}

        {/* Mastery */}
        {attempt.mode !== 'practice' && (
          <section>
            <SectionHeader title={t('national.result.byChapter')} />
            <div className="mt-1 divide-y divide-line">
              {r.byChapter.map((c) => (
                <MasteryMeter key={c.id} label={L(chapterById[c.id].title)} percent={c.percent} correct={c.correct} total={c.total} onClick={attempt.mode === 'exam' ? () => navigate(`/national/practice/${c.id}`) : undefined} />
              ))}
            </div>
            {attempt.mode === 'exam' && <p className="mt-2 text-caption text-ink3">{weakHere.length ? t('national.result.tapToPractise', { n: GAP_THRESHOLD }) : t('national.result.noWeakHere', { n: GAP_THRESHOLD })}</p>}
          </section>
        )}

        <section>
          <SectionHeader title={t('national.result.byStandard')} />
          <div className="mt-1 divide-y divide-line">
            {r.byStandard.map((s) => (
              <MasteryMeter key={s.id} label={L(standardById[s.id].title)} percent={s.percent} correct={s.correct} total={s.total} />
            ))}
          </div>
        </section>

        {attempt.mode === 'exam' ? (
          <Button block variant="ghost" onClick={() => navigate('/national/exams')}>
            {t('national.exam.backToExams')}
          </Button>
        ) : attempt.mode === 'practice' ? (
          <Button block variant="ghost" onClick={() => navigate(reviewLink)}>
            {t('national.result.review')}
          </Button>
        ) : null}
      </StateSwitch>
    </Screen>
  );
}
