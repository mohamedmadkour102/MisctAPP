import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, X, Zap } from 'lucide-react';
import { Button, Dialog, IconButton, IconTile, ListGroup, ListRow, NavBar, QuizOption, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, TimerPill, cn, toast, useAction, useCountdown, useDisclosure, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { MARKER_KEYS, chapterById, examById, questionById, type NAttempt } from '../data';
import { CHALLENGE_SECONDS, CHALLENGE_SIZE, challengeBest, examsForTrack } from '../logic';
import { abandonAttempt, saveAnswer, setAttemptIndex, startChallenge, submitAttempt, useNational } from '../store';
import { RadioRow, SubjectTile, resultLink, useInsights } from '../ui';

/** /national/challenge — the lobby, or the sprint itself while one is running. */
export function Challenge() {
  const open = useNational((s) => Object.values(s.attempts).find((a) => a.mode === 'challenge' && a.status === 'inProgress'));
  return open ? <Sprint attempt={open} /> : <Lobby />;
}

function Lobby() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('national.challenge');
  const profile = useNational((s) => s.profile);
  const ins = useInsights();
  const pools = examsForTrack(profile.track);
  const [poolId, setPoolId] = useState(pools[0]?.id ?? '');
  const start = useAction(() => startChallenge(poolId));
  const past = ins.submitted.filter((a) => a.mode === 'challenge').reverse();

  return (
    <Screen
      bar={<NavBar title={t('national.challenge.title')} fallback="/national" />}
      footer={
        <StickyFooter>
          <Button block icon={Zap} disabled={!poolId} loading={start.pending} onClick={() => start.run()}>
            {t('national.challenge.start')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />}>
        <section className="flex items-start gap-3">
          <IconTile icon={Zap} tone="amber" size={48} />
          <div className="min-w-0 flex-1">
            <h2 className="tnum text-heading font-bold text-ink">{t('national.challenge.headline', { n: CHALLENGE_SIZE, min: CHALLENGE_SECONDS / 60 })}</h2>
            <p className="mt-1 text-body text-ink2">{t('national.challenge.body')}</p>
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.challenge.pool')} />
          <ListGroup>
            <div role="radiogroup" aria-label={t('national.challenge.pool')} className="divide-y divide-line">
              {pools.map((e) => {
                const best = challengeBest(ins.submitted, e.id);
                return (
                  <RadioRow
                    key={e.id}
                    selected={poolId === e.id}
                    onSelect={() => setPoolId(e.id)}
                    leading={<SubjectTile subject={e.subjectId} size={36} />}
                    title={L(e.title)}
                    subtitle={best ? t('national.challenge.best', { n: best.result!.correct, total: best.result!.total, time: fmt.clock(best.result!.durationSec) }) : t('national.challenge.noBest')}
                  />
                );
              })}
            </div>
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.challenge.history')} count={past.length || undefined} />
          {past.length === 0 ? (
            <p className="text-caption text-ink3">{t('national.challenge.noHistory')}</p>
          ) : (
            <ListGroup>
              {past.map((a) => {
                const isBest = !!a.examId && challengeBest(ins.submitted, a.examId)?.id === a.id;
                return (
                  <ListRow
                    key={a.id}
                    leading={<IconTile icon={isBest ? Trophy : Zap} tone={isBest ? 'orange' : 'slate'} />}
                    title={L(examById[a.examId ?? '']?.title)}
                    subtitle={`${fmt.when(a.submittedAt!)} · ${fmt.clock(a.result!.durationSec)}${isBest ? ` · ${t('national.challenge.bestTag')}` : ''}`}
                    meta={
                      <span className="font-bold text-ink">
                        {a.result!.correct}/{a.result!.total}
                      </span>
                    }
                    chevron
                    onClick={() => navigate(resultLink(a.id))}
                  />
                );
              })}
            </ListGroup>
          )}
        </section>
      </StateSwitch>
    </Screen>
  );
}

function Sprint({ attempt }: { attempt: NAttempt }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const quit = useDisclosure();
  const total = attempt.questionIds.length;
  const index = Math.min(attempt.index, total - 1);
  const questionId = attempt.questionIds[index];
  const question = questionById[questionId];
  const selected = attempt.answers[questionId] as number | undefined;
  const [locked, setLocked] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finish = useCallback(
    (auto: boolean) => {
      submitAttempt(attempt.id, { auto });
      if (auto) toast(t('national.challenge.timeUp'));
      navigate(resultLink(attempt.id), { replace: true });
    },
    [attempt.id, navigate, t],
  );
  const left = useCountdown(attempt.deadline, () => finish(true)) ?? 0;

  const advance = () => {
    setLocked(false);
    if (index === total - 1) finish(false);
    else setAttemptIndex(attempt.id, index + 1);
  };
  const choose = (option: number) => {
    if (locked) return;
    if (saveAnswer(attempt.id, questionId, option) == null) return;
    setLocked(true);
    timer.current = window.setTimeout(advance, 320);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <header className="shrink-0 bg-bar pt-safe text-white">
        <div className="flex h-14 items-center gap-1 ps-1 pe-3">
          <IconButton icon={X} tone="on" label={t('national.challenge.quit')} onClick={quit.show} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-body font-bold">{t('national.challenge.title')}</h1>
            <p className="tnum truncate text-caption text-white/70">{t('national.runner.questionOf', { n: index + 1, total })}</p>
          </div>
          <TimerPill seconds={left} onDark />
        </div>
        <div className="flex gap-1.5 px-4 pb-3" role="img" aria-label={t('national.runner.questionOf', { n: index + 1, total })}>
          {attempt.questionIds.map((id, i) => (
            <span key={id} className={cn('h-1.5 flex-1 rounded-full', attempt.answers[id] != null ? 'bg-cyan' : i === index ? 'bg-white' : 'bg-white/20')} />
          ))}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div key={questionId} className="space-y-5 px-4 pb-8 pt-4 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <SubjectTile subject={question.subjectId} size={36} />
            <p className="auto-dir min-w-0 flex-1 truncate text-caption font-semibold text-ink2">{L(chapterById[question.chapterId].title)}</p>
          </div>
          <h2 className="auto-dir text-heading font-semibold leading-relaxed text-ink">{L(question.stem)}</h2>
          <div role="radiogroup" aria-label={t('national.runner.options')} className="space-y-2.5">
            {question.options.map((o, i) => (
              <QuizOption key={i} marker={t(MARKER_KEYS[i])} label={L(o)} state={selected === i ? 'selected' : 'idle'} disabled={locked} onClick={() => choose(i)} />
            ))}
          </div>
          <p className="text-center text-caption text-ink3">{t('national.challenge.tapHint')}</p>
        </div>
      </main>

      <div className="shrink-0 border-t border-line bg-surface pb-safe">
        <div className="px-4 py-3">
          <Button block variant="outline" disabled={locked} onClick={advance}>
            {index === total - 1 ? t('national.challenge.finish') : t('national.challenge.skip')}
          </Button>
        </div>
      </div>

      <Dialog
        open={quit.open}
        onClose={quit.hide}
        icon={X}
        tone="danger"
        title={t('national.challenge.quitTitle')}
        body={t('national.challenge.quitBody')}
        confirmLabel={t('national.challenge.quitConfirm')}
        cancelLabel={t('national.runner.keepWorking')}
        onConfirm={() => abandonAttempt(attempt.id)}
      />
    </div>
  );
}
