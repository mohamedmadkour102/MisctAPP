import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, Lightbulb, LogOut, Trash2, X, XCircle } from 'lucide-react';
import { Button, Dialog, NavBar, Notice, Screen, StickyFooter, TimerPill, cn, toast, useAction, useCountdown } from '@/components';
import type { Answer, Attempt, Exercise } from '@/data/types';
import { useL, useT } from '@/i18n';
import { isAnswered, isCorrect } from '@/lib/scoring';
import { saveAnswer, setAttemptIndex } from '@/state/actions';
import { useDb } from '@/state/db';
import { LeaveOption, RunnerBlank } from './AssessmentRunner';
import { useBackGuard } from './guard';
import { Explanation, QuestionInput, QuestionReview } from './questions';
import { useAttemptSession, type AttemptSession } from './session';

/** /learning/exercise/:id/run — practice mode: answer, check, learn, next. */
export function ExerciseRunner() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const exercise = useDb((s) => s.exercises[id]);
  const session = useAttemptSession('exercise', id, `/learning/exercise/${id}`, params.get('timed') === '1');
  if (!exercise || !session.attempt) return <RunnerBlank />;
  return <PracticeBody key={session.attempt.id} exercise={exercise} attempt={session.attempt} session={session} />;
}

function PracticeBody({ exercise, attempt, session }: { exercise: Exercise; attempt: Attempt; session: AttemptSession }) {
  const t = useT();
  const L = useL();
  const questions = exercise.questions;
  const total = questions.length;
  const index = Math.min(Math.max(0, attempt.currentIndex), total - 1);
  const q = questions[index];
  const answer: Answer | undefined = attempt.answers[q.id];
  const isLast = index === total - 1;

  const [checked, setChecked] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [leaveMode, setLeaveMode] = useState<'closed' | 'menu' | 'discard'>('closed');
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);

  const rearm = useBackGuard(() => setLeaveMode((m) => (m === 'closed' ? 'menu' : m)));
  const keepGoing = () => {
    setLeaveMode('closed');
    rearm();
  };

  const left = useCountdown(attempt.expiresAt, () => {
    if (session.submit(true)) toast(t('tasks.runner.timeUpToast'));
  });
  const finish = useAction(() => session.submit(false));

  const ready = isAnswered(q, answer);
  const correct = isCorrect(q, answer);
  // Questions before the current one have been checked; the current one once "Check" was tapped.
  const outcomes = questions.map((x, i) => (i < index || (i === index && checked) ? isCorrect(x, attempt.answers[x.id]) : undefined));
  const correctSoFar = outcomes.filter((x) => x === true).length;
  const checkedSoFar = outcomes.filter((x) => x !== undefined).length;

  useEffect(() => {
    heading.current?.closest('main')?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [index]);
  useEffect(() => {
    if (checked) feedback.current?.focus({ preventScroll: false });
  }, [checked]);

  const next = () => {
    setChecked(false);
    setHintShown(false);
    setAttemptIndex(attempt.id, index + 1);
  };

  return (
    <Screen
      padded={false}
      bar={
        <NavBar
          close={X}
          onBack={() => setLeaveMode('menu')}
          title={L(exercise.title)}
          subtitle={t('tasks.practice.questionOf', { n: index + 1, total })}
          actions={
            left != null ? (
              <span className="pe-3">
                <TimerPill seconds={left} />
              </span>
            ) : undefined
          }
        />
      }
      footer={
        <StickyFooter>
          {checked ? (
            isLast ? (
              <Button block loading={finish.pending} onClick={() => void finish.run()}>
                {t('tasks.practice.seeResults')}
              </Button>
            ) : (
              <Button block iconEnd={ArrowRight} flipIcon onClick={next}>
                {t('tasks.practice.nextQuestion')}
              </Button>
            )
          ) : (
            <div className="flex gap-2.5">
              <Button variant="outline" icon={Eye} onClick={() => setChecked(true)}>
                {t('tasks.practice.showAnswer')}
              </Button>
              <Button className="min-w-0 flex-1" disabled={!ready} onClick={() => setChecked(true)}>
                {t('tasks.practice.check')}
              </Button>
            </div>
          )}
        </StickyFooter>
      }
    >
      <div className="space-y-5 px-4 pb-8 pt-4">
        {/* Progress: one segment per question */}
        <div className="space-y-2">
          <ol className="flex gap-1.5" aria-label={t('tasks.practice.progressLabel', { n: checkedSoFar, total })}>
            {outcomes.map((o, i) => (
              <li
                key={questions[i].id}
                aria-current={i === index ? 'step' : undefined}
                className={cn('h-1.5 flex-1 rounded-full transition-colors', o === true && 'bg-success', o === false && 'bg-danger', o === undefined && (i === index ? 'bg-cyan' : 'bg-line'))}
              />
            ))}
          </ol>
          <p className="tnum flex items-center justify-between text-caption text-ink3">
            <span>{t(`tasks.q.type.${q.type}`)}</span>
            {checkedSoFar > 0 && <span>{t('tasks.practice.correctSoFar', { n: correctSoFar, total: checkedSoFar })}</span>}
          </p>
        </div>

        <div key={q.id} className="animate-fade-in space-y-5">
          <h2 ref={heading} tabIndex={-1} className="auto-dir text-heading font-semibold leading-relaxed text-ink">
            {L(q.stem)}
          </h2>

          {checked ? (
            <>
              <div
                ref={feedback}
                tabIndex={-1}
                role="status"
                className={cn('flex animate-pop-in items-center gap-3 rounded-card p-3.5', correct ? 'bg-tint-green text-success-ink' : ready ? 'bg-tint-red text-danger-ink' : 'bg-tint-slate text-ink2')}
              >
                {correct ? <CheckCircle2 size={22} aria-hidden /> : ready ? <XCircle size={22} aria-hidden /> : <Eye size={22} aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="text-body font-bold">{t(correct ? 'tasks.practice.correctTitle' : ready ? 'tasks.practice.wrongTitle' : 'tasks.practice.revealedTitle')}</p>
                  <p className="text-caption opacity-90">{t(correct ? 'tasks.practice.correctBody' : ready ? 'tasks.practice.wrongBody' : 'tasks.practice.revealedBody')}</p>
                </div>
              </div>
              <QuestionReview question={q} answer={answer} />
              <Explanation question={q} />
            </>
          ) : (
            <>
              <QuestionInput question={q} answer={answer} onChange={(a) => saveAnswer(attempt.id, q.id, a)} seed={attempt.id} />
              {q.hint &&
                (hintShown ? (
                  <div role="status">
                    <Notice tone="brand" icon={Lightbulb} title={t('tasks.practice.hintTitle')}>
                      <span className="auto-dir block">{L(q.hint)}</span>
                    </Notice>
                  </div>
                ) : (
                  <Button variant="ghost" size="sm" icon={Lightbulb} onClick={() => setHintShown(true)}>
                    {t('tasks.practice.showHint')}
                  </Button>
                ))}
            </>
          )}
        </div>
      </div>

      <Dialog open={leaveMode === 'menu'} onClose={keepGoing} icon={LogOut} title={t('tasks.practice.leaveTitle')} body={t('tasks.practice.leaveBody')} confirmLabel={t('tasks.runner.keepGoing')} cancelLabel={null} onConfirm={keepGoing}>
        <div className="space-y-2.5">
          <LeaveOption icon={LogOut} title={t('tasks.runner.saveLeave')} hint={t(attempt.expiresAt ? 'tasks.runner.saveLeaveHint' : 'tasks.practice.saveLeaveHint')} onClick={() => session.leave(false)} />
          <LeaveOption icon={Trash2} danger title={t('tasks.practice.discard')} hint={t('tasks.practice.discardHint')} onClick={() => setLeaveMode('discard')} />
        </div>
      </Dialog>
      <Dialog
        open={leaveMode === 'discard'}
        onClose={() => setLeaveMode('menu')}
        tone="danger"
        icon={Trash2}
        title={t('tasks.practice.discardTitle')}
        body={t('tasks.practice.discardBody')}
        confirmLabel={t('tasks.runner.discardConfirm')}
        cancelLabel={t('common.back')}
        onConfirm={() => session.leave(true)}
      />
    </Screen>
  );
}
