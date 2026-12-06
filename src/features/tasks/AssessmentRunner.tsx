import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, Flag, LayoutGrid, LogOut, Send, Trash2, X, type LucideIcon } from 'lucide-react';
import { Badge, BottomSheet, Button, Dialog, NavBar, Notice, Screen, Spinner, TimerPill, cn, toast, useAction, useCountdown } from '@/components';
import type { Answer, Assessment, Attempt } from '@/data/types';
import { useDir, useL, useT } from '@/i18n';
import { isAnswered } from '@/lib/scoring';
import { saveAnswer, setAttemptIndex, toggleFlag } from '@/state/actions';
import { useDb } from '@/state/db';
import { useBackGuard } from './guard';
import { QuestionInput, QuestionMeta, countAnswered } from './questions';
import { useAttemptSession, type AttemptSession } from './session';

/** /learning/assessment/:id/run — the timed runner. */
export function AssessmentRunner() {
  const { id = '' } = useParams();
  const assessment = useDb((s) => s.assessments[id]);
  const session = useAttemptSession('assessment', id, `/learning/assessment/${id}`);
  if (!assessment || !session.attempt) return <RunnerBlank />;
  return <RunnerBody key={session.attempt.id} assessment={assessment} attempt={session.attempt} session={session} />;
}

/** Shown for the instant between starting / finishing an attempt and the next screen. */
export function RunnerBlank() {
  return (
    <div className="grid h-full place-items-center bg-app" aria-busy="true">
      <Spinner size={26} className="text-ink3" />
    </div>
  );
}

/** Two-line option inside the "leave" dialog. */
export function LeaveOption({ icon: Icon, title, hint, danger, onClick }: { icon: LucideIcon; title: string; hint: string; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press flex min-h-[56px] w-full items-center gap-3 rounded-card border border-line2 bg-surface px-3.5 py-2.5 text-start active:bg-sunken">
      <Icon size={20} aria-hidden className={danger ? 'text-danger-ink' : 'text-ink2 rtl:-scale-x-100'} />
      <span className="min-w-0 flex-1">
        <span className={cn('block text-body font-semibold', danger ? 'text-danger-ink' : 'text-ink')}>{title}</span>
        <span className="block text-caption text-ink3">{hint}</span>
      </span>
    </button>
  );
}

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

function RunnerBody({ assessment, attempt, session }: { assessment: Assessment; attempt: Attempt; session: AttemptSession }) {
  const t = useT();
  const L = useL();
  const dir = useDir();
  const questions = assessment.questions;
  const total = questions.length;
  const index = Math.min(Math.max(0, attempt.currentIndex), total - 1);
  const q = questions[index];
  const answer: Answer | undefined = attempt.answers[q.id];
  const answered = countAnswered(questions, attempt.answers);
  const unanswered = total - answered;
  const flaggedCount = attempt.flagged.filter((id) => questions.some((x) => x.id === id)).length;
  const flagged = attempt.flagged.includes(q.id);
  const isLast = index === total - 1;
  const done = isAnswered(q, answer);
  const partial = !done && !!answer && (Object.keys(answer.pairs ?? {}).length > 0 || !!answer.optionIds?.length || !!answer.text?.trim());

  const [navOpen, setNavOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [leaveMode, setLeaveMode] = useState<'closed' | 'menu' | 'discard'>('closed');
  const [savedTick, setSavedTick] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const warned = useRef(false);

  const rearm = useBackGuard(() => setLeaveMode((m) => (m === 'closed' ? 'menu' : m)));
  const keepGoing = () => {
    setLeaveMode('closed');
    rearm();
  };

  const left = useCountdown(attempt.expiresAt, () => {
    if (session.submit(true)) toast(t('tasks.runner.timeUpToast'));
  });
  const low = left != null && left <= 60;
  useEffect(() => {
    if (low && !warned.current && (left ?? 0) > 0) {
      warned.current = true;
      toast(t('tasks.runner.lowTimeToast'), { tone: 'danger' });
    }
  }, [low, left, t]);

  const submit = useAction(() => session.submit(false));

  const go = (i: number) => setAttemptIndex(attempt.id, Math.min(Math.max(0, i), total - 1));
  const save = (next: Answer) => {
    saveAnswer(attempt.id, q.id, next);
    setSavedTick((n) => n + 1);
  };
  const openSubmit = () => {
    setNavOpen(false);
    setSubmitOpen(true);
  };
  const goFirstUnanswered = () => {
    const i = questions.findIndex((x) => !isAnswered(x, attempt.answers[x.id]));
    if (i >= 0) go(i);
    setSubmitOpen(false);
  };

  // A new question: start at the top and move focus to it (keyboard and screen-reader users).
  useEffect(() => {
    heading.current?.closest('main')?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  // Keyboard: arrows move between questions, 1–9 pick an option, F flags.
  const onKey = useRef<(e: KeyboardEvent) => void>(() => undefined);
  onKey.current = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
    if (document.querySelector('[aria-modal="true"]')) return;
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === forward && !isLast) go(index + 1);
    else if (e.key === backward && index > 0) go(index - 1);
    else if (e.key === 'f' || e.key === 'F') toggleFlag(attempt.id, q.id);
    else if (/^[1-9]$/.test(e.key) && (q.type === 'mcq' || q.type === 'tf' || q.type === 'multi')) {
      const option = q.options?.[Number(e.key) - 1];
      if (!option) return;
      if (q.type === 'multi') {
        const picked = answer?.optionIds ?? [];
        save({ optionIds: picked.includes(option.id) ? picked.filter((x) => x !== option.id) : [...picked, option.id] });
      } else save({ optionIds: [option.id] });
    } else return;
    e.preventDefault();
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const answeredLabel = t('tasks.runner.answeredOf', { n: answered, total });

  return (
    <Screen
      padded={false}
      bar={
        <>
          <NavBar
            tone="navy"
            close={X}
            onBack={() => setLeaveMode('menu')}
            title={t('tasks.runner.questionOf', { n: index + 1, total })}
            subtitle={L(assessment.title)}
            actions={
              left != null ? (
                <span className="pe-3">
                  <TimerPill seconds={left} onDark />
                </span>
              ) : undefined
            }
          />
          <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={answeredLabel} className="h-1 w-full shrink-0 bg-line">
            <div className="h-full bg-cyan transition-[width] duration-300 ease-out" style={{ width: `${(answered / Math.max(1, total)) * 100}%` }} />
          </div>
        </>
      }
      footer={
        <div className="shrink-0 border-t border-line bg-surface pb-safe">
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
            <button
              type="button"
              aria-pressed={flagged}
              aria-keyshortcuts="F"
              onClick={() => toggleFlag(attempt.id, q.id)}
              className={cn('press inline-flex min-h-[44px] items-center gap-1.5 rounded-ctl px-2.5 text-caption font-semibold', flagged ? 'text-orange-ink' : 'text-ink2')}
            >
              <Flag size={16} aria-hidden fill={flagged ? 'currentColor' : 'none'} />
              {t(flagged ? 'tasks.runner.unflag' : 'tasks.runner.flag')}
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setNavOpen(true)} className="press inline-flex min-h-[44px] items-center gap-1.5 rounded-ctl px-2.5 text-caption font-semibold text-cyan-ink">
              <LayoutGrid size={16} aria-hidden />
              {t('tasks.runner.questions')}
              <span className="tnum font-medium text-ink3">{t('tasks.runner.countOf', { n: answered, total })}</span>
            </button>
          </div>
          <div className="flex gap-2.5 px-4 pb-3 pt-1">
            <Button variant="outline" className="min-w-0 flex-1" disabled={index === 0} onClick={() => go(index - 1)}>
              {t('common.previous')}
            </Button>
            {isLast ? (
              <Button className="min-w-0 flex-[1.5]" onClick={openSubmit}>
                {t('tasks.runner.reviewSubmit')}
              </Button>
            ) : (
              <Button className="min-w-0 flex-[1.5]" iconEnd={ArrowRight} flipIcon onClick={() => go(index + 1)}>
                {t('common.next')}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 px-4 pb-8 pt-4">
        {low && (
          <div role="alert">
            <Notice tone="danger" icon={AlertTriangle} title={t('tasks.runner.lowTimeTitle')}>
              {t('tasks.runner.lowTimeBody')}
            </Notice>
          </div>
        )}
        <div key={q.id} className="animate-fade-in space-y-5">
          <header className="space-y-2">
            <div className="flex min-h-[24px] items-center justify-between gap-3">
              <QuestionMeta question={q} />
              {flagged && (
                <Badge tone="brand" icon={Flag}>
                  {t('tasks.runner.flagged')}
                </Badge>
              )}
            </div>
            <h2 ref={heading} tabIndex={-1} className="auto-dir text-heading font-semibold leading-relaxed text-ink">
              {L(q.stem)}
            </h2>
          </header>
          <QuestionInput question={q} answer={answer} onChange={save} seed={attempt.id} />
          <p role="status" className="flex min-h-[20px] items-center gap-1.5 text-caption">
            {done ? (
              <span key={savedTick} className="flex animate-fade-in items-center gap-1.5 font-medium text-success-ink">
                <Check size={14} strokeWidth={2.6} aria-hidden />
                {t('tasks.runner.saved')}
              </span>
            ) : (
              <span className="text-ink3">{t(partial ? 'tasks.runner.savedPartial' : 'tasks.runner.notAnswered')}</span>
            )}
          </p>
        </div>
      </div>

      {/* Question navigator */}
      <BottomSheet
        open={navOpen}
        onClose={() => setNavOpen(false)}
        title={t('tasks.runner.questions')}
        subtitle={answeredLabel}
        footer={
          <Button block icon={Send} onClick={openSubmit}>
            {t('tasks.runner.reviewSubmit')}
          </Button>
        }
      >
        <ol className="grid grid-cols-5 gap-3 px-0.5 pt-2">
          {questions.map((x, i) => {
            const ok = isAnswered(x, attempt.answers[x.id]);
            const flag = attempt.flagged.includes(x.id);
            const current = i === index;
            const state = [t(ok ? 'tasks.runner.legendAnswered' : 'tasks.runner.legendUnanswered'), flag ? t('tasks.runner.legendFlagged') : '', current ? t('tasks.runner.legendCurrent') : ''].filter(Boolean).join(t('tasks.q.listSeparator'));
            return (
              <li key={x.id}>
                <button
                  type="button"
                  aria-current={current ? 'step' : undefined}
                  aria-label={t('tasks.runner.navItem', { n: i + 1, state })}
                  onClick={() => {
                    go(i);
                    setNavOpen(false);
                  }}
                  className={cn(
                    'press tnum relative grid h-12 w-full place-items-center rounded-ctl border text-body font-bold',
                    ok ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface text-ink2',
                    current && 'ring-2 ring-cyan ring-offset-2 ring-offset-surface',
                  )}
                >
                  {i + 1}
                  {flag && (
                    <span className="absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-orange text-onaccent">
                      <Flag size={11} fill="currentColor" aria-hidden />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-caption text-ink3" aria-hidden>
          <li className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-sm bg-navy" />
            {t('tasks.runner.legendAnswered')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-sm border border-line2 bg-surface" />
            {t('tasks.runner.legendUnanswered')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-orange text-onaccent">
              <Flag size={8} fill="currentColor" />
            </span>
            {t('tasks.runner.legendFlagged')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-sm border border-line2 ring-2 ring-cyan" />
            {t('tasks.runner.legendCurrent')}
          </li>
        </ul>
      </BottomSheet>

      {/* Submit */}
      <Dialog
        open={submitOpen}
        onClose={() => !submit.pending && setSubmitOpen(false)}
        icon={Send}
        title={t('tasks.runner.submitTitle')}
        body={unanswered === 0 && flaggedCount === 0 ? t('tasks.runner.submitAllDone') : t('tasks.runner.submitBody')}
        confirmLabel={t('tasks.runner.submitConfirm')}
        cancelLabel={t('tasks.runner.keepWorking')}
        onConfirm={() => void submit.run()}
        loading={submit.pending}
      >
        <div className="space-y-2.5">
          <dl className="tnum divide-y divide-line rounded-card bg-sunken px-3 text-caption">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-ink2">{t('tasks.runner.legendAnswered')}</dt>
              <dd className="font-bold text-ink">{t('tasks.runner.countOf', { n: answered, total })}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className={cn('flex items-center gap-1.5', unanswered ? 'font-semibold text-danger-ink' : 'text-ink2')}>
                {unanswered > 0 && <AlertTriangle size={14} aria-hidden />}
                {t('tasks.runner.legendUnanswered')}
              </dt>
              <dd className={cn('font-bold', unanswered ? 'text-danger-ink' : 'text-ink')}>{unanswered}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className={cn('flex items-center gap-1.5', flaggedCount ? 'font-semibold text-orange-ink' : 'text-ink2')}>
                {flaggedCount > 0 && <Flag size={14} aria-hidden />}
                {t('tasks.runner.legendFlagged')}
              </dt>
              <dd className={cn('font-bold', flaggedCount ? 'text-orange-ink' : 'text-ink')}>{flaggedCount}</dd>
            </div>
          </dl>
          {unanswered > 0 && (
            <Button variant="ghost" size="sm" block onClick={goFirstUnanswered} disabled={submit.pending}>
              {t('tasks.runner.goUnanswered')}
            </Button>
          )}
          <p className="text-caption text-ink3">{t('tasks.runner.submitFinal')}</p>
        </div>
      </Dialog>

      {/* Leave */}
      <Dialog open={leaveMode === 'menu'} onClose={keepGoing} icon={LogOut} title={t('tasks.runner.leaveTitle')} body={t('tasks.runner.leaveBody')} confirmLabel={t('tasks.runner.keepGoing')} cancelLabel={null} onConfirm={keepGoing}>
        <div className="space-y-2.5">
          <LeaveOption icon={LogOut} title={t('tasks.runner.saveLeave')} hint={t('tasks.runner.saveLeaveHint')} onClick={() => session.leave(false)} />
          <LeaveOption icon={Trash2} danger title={t('tasks.runner.discard')} hint={t('tasks.runner.discardHint')} onClick={() => setLeaveMode('discard')} />
        </div>
      </Dialog>
      <Dialog
        open={leaveMode === 'discard'}
        onClose={() => setLeaveMode('menu')}
        tone="danger"
        icon={Trash2}
        title={t('tasks.runner.discardTitle')}
        body={t('tasks.runner.discardBody', { n: answered })}
        confirmLabel={t('tasks.runner.discardConfirm')}
        cancelLabel={t('common.back')}
        onConfirm={() => session.leave(true)}
      />
    </Screen>
  );
}
