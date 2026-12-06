import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, ClipboardList, CloudOff, Flag, LayoutGrid, Lightbulb, LogOut, Send, X } from 'lucide-react';
import { BottomSheet, Button, Dialog, EmptyState, IconButton, KeyValue, ListGroup, NavBar, Notice, QuizOption, Screen, Spinner, TimerPill, cn, toast, useAction, useCountdown, useDisclosure } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useDemo } from '@/state/demo';
import { MARKER_KEYS, chapterById, examById, questionById, type NAttempt } from '../data';
import { answeredCount } from '../logic';
import { recordHint, saveAnswer, setAttemptIndex, submitAttempt, sweepExpired, toggleFlag, useNational } from '../store';
import { SubjectTile, resultLink, useSubjectName } from '../ui';

/** /national/attempt/:attemptId — routes each kind of attempt to the right place. */
export function ExamRunner() {
  const t = useT();
  const navigate = useNavigate();
  const { attemptId = '' } = useParams();
  const attempt = useNational((s) => s.attempts[attemptId]);

  // A clock that ran out before this screen opened is settled first.
  useEffect(() => {
    sweepExpired();
  }, [attemptId]);

  if (!attempt) {
    return (
      <Screen bar={<NavBar title={t('national.exams.title')} fallback="/national/exams" />}>
        <EmptyState icon={ClipboardList} title={t('national.runner.missingTitle')} body={t('national.runner.missingBody')} actionLabel={t('national.exam.backToExams')} onAction={() => navigate('/national/exams', { replace: true })} />
      </Screen>
    );
  }
  if (attempt.status === 'submitted') return <Navigate to={resultLink(attempt.id)} replace />;
  if (attempt.mode === 'practice') return <Navigate to={`/national/practice/${attempt.chapterId}`} replace />;
  if (attempt.mode === 'challenge') return <Navigate to="/national/challenge" replace />;
  return <Runner attempt={attempt} />;
}

function Runner({ attempt }: { attempt: NAttempt }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const subjectName = useSubjectName();
  const offline = useDemo((s) => s.forced) === 'offline';
  const exam = examById[attempt.examId ?? ''];
  const total = attempt.questionIds.length;
  const index = Math.min(attempt.index, total - 1);
  const questionId = attempt.questionIds[index];
  const question = questionById[questionId];
  const selected = attempt.answers[questionId];
  const flagged = attempt.flagged.includes(questionId);
  const hintUsed = attempt.hints.includes(questionId);
  const answered = answeredCount(attempt);
  const unanswered = total - answered;
  const last = index === total - 1;

  const leave = useDisclosure();
  const nav = useDisclosure();
  const status = useDisclosure();
  const hint = useDisclosure();
  const confirm = useDisclosure();
  const main = useRef<HTMLElement>(null);

  /* Timer — at zero the attempt is submitted as it stands; the parent then redirects to the result. */
  const autoSubmit = useCallback(() => {
    submitAttempt(attempt.id, { auto: true });
    toast(t('national.runner.autoSubmitted'));
  }, [attempt.id, t]);
  const left = useCountdown(attempt.deadline, autoSubmit) ?? 0;

  const warned = useRef(new Set<number>());
  useEffect(() => {
    for (const mark of [300, 60]) {
      if (left === mark && !warned.current.has(mark)) {
        warned.current.add(mark);
        toast(t(mark === 300 ? 'national.runner.fiveLeft' : 'national.runner.oneLeft'));
      }
    }
  }, [left, t]);

  /* Autosave — every answer is written straight away with its own sequence number. */
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);
  const choose = (option: number) => {
    if (selected === option) return;
    if (saveAnswer(attempt.id, questionId, option) == null) return;
    setSaving(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaving(false), 480);
  };

  const go = (i: number) => {
    setAttemptIndex(attempt.id, i);
    main.current?.scrollTo({ top: 0 });
  };

  const submit = useAction(() => submitAttempt(attempt.id), { success: t('national.runner.submitted') });
  const firstUnanswered = attempt.questionIds.findIndex((id) => attempt.answers[id] == null);

  if (!exam || !question) return <Navigate to="/national/exams" replace />;
  const chapter = chapterById[question.chapterId];

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      {/* Immersive bar: title, position, clock, answered progress, save state */}
      <header className="shrink-0 bg-bar pt-safe text-white">
        <div className="flex h-14 items-center gap-1 ps-1 pe-3">
          <IconButton icon={X} tone="on" label={t('national.runner.leave')} onClick={leave.show} />
          <div className="min-w-0 flex-1">
            <h1 className="auto-dir truncate text-body font-bold">{L(exam.title)}</h1>
            <p className="tnum truncate text-caption text-white/70">{t('national.runner.questionOf', { n: index + 1, total })}</p>
          </div>
          <button type="button" onClick={status.show} aria-label={t('national.runner.statusOpen')} className="press inline-flex min-h-[48px] items-center rounded-full">
            <TimerPill seconds={left} onDark />
          </button>
        </div>
        <div className="px-4 pb-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={t('national.answeredOf', { n: answered, total })}>
            <div className="h-full rounded-full bg-cyan transition-[width] duration-300 ease-out" style={{ width: `${(answered / total) * 100}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-micro font-medium text-white/75">
            <span className="tnum">{t('national.answeredOf', { n: answered, total })}</span>
            <span className="tnum inline-flex items-center gap-1" aria-live="polite">
              {saving ? (
                <>
                  <Spinner size={12} />
                  {t('national.runner.saving')}
                </>
              ) : attempt.clientSeq === 0 ? (
                t('national.runner.autosave')
              ) : offline ? (
                <>
                  <CloudOff size={12} aria-hidden />
                  {t('national.runner.savedOffline', { n: attempt.clientSeq })}
                </>
              ) : (
                <>
                  <Check size={12} strokeWidth={3} aria-hidden />
                  {t('national.runner.saved', { n: attempt.clientSeq })}
                </>
              )}
            </span>
          </div>
        </div>
      </header>

      {/* One question per screen */}
      <main ref={main} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div key={questionId} className="space-y-5 px-4 pb-8 pt-4 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <SubjectTile subject={question.subjectId} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-caption font-semibold text-ink">{subjectName(question.subjectId)}</p>
              <p className="auto-dir truncate text-micro text-ink3">
                {L(chapter.title)} · {t(`national.difficulty.${question.difficulty}`)}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={flagged}
              onClick={() => toggleFlag(attempt.id, questionId)}
              className={cn(
                'press relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-semibold after:absolute after:-inset-y-1.5 after:inset-x-0',
                flagged ? 'border-warning bg-tint-amber text-warning-ink' : 'border-line2 bg-surface text-ink2',
              )}
            >
              <Flag size={14} aria-hidden fill={flagged ? 'currentColor' : 'none'} />
              {flagged ? t('national.runner.flagged') : t('national.runner.flag')}
            </button>
          </div>

          <div>
            <p className="overline tnum">{t('national.runner.questionN', { n: index + 1 })}</p>
            <h2 className="auto-dir mt-2 text-heading font-semibold leading-relaxed text-ink">{L(question.stem)}</h2>
          </div>

          <div role="radiogroup" aria-label={t('national.runner.options')} className="space-y-2.5">
            {question.options.map((o, i) => (
              <QuizOption key={i} marker={t(MARKER_KEYS[i])} label={L(o)} state={selected === i ? 'selected' : 'idle'} onClick={() => choose(i)} />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" icon={Lightbulb} onClick={hint.show} className="-ms-2">
              {hintUsed ? t('national.runner.viewHint') : t('national.runner.hint')}
            </Button>
            <span className="tnum text-caption text-ink3">{t('national.runner.hintsUsed', { n: attempt.hints.length })}</span>
          </div>
        </div>
      </main>

      {/* Previous · navigator · next */}
      <div className="shrink-0 border-t border-line bg-surface pb-safe">
        <div className="flex items-center gap-2 px-4 py-3">
          <Button variant="outline" disabled={index === 0} onClick={() => go(index - 1)}>
            {t('common.previous')}
          </Button>
          <Button variant="outline" icon={LayoutGrid} onClick={nav.show} aria-label={t('national.runner.navigator')}>
            <span className="tnum" dir="ltr">
              {index + 1}/{total}
            </span>
          </Button>
          {last ? (
            <Button className="min-w-0 flex-1" icon={Send} onClick={confirm.show}>
              {t('common.submit')}
            </Button>
          ) : (
            <Button className="min-w-0 flex-1" iconEnd={ArrowRight} flipIcon onClick={() => go(index + 1)}>
              {t('common.next')}
            </Button>
          )}
        </div>
      </div>

      {/* Question navigator */}
      <BottomSheet
        open={nav.open}
        onClose={nav.hide}
        title={t('national.runner.navigator')}
        subtitle={t('national.runner.navSummary', { answered, unanswered, flagged: attempt.flagged.length })}
        footer={
          <Button
            block
            variant="secondary"
            icon={Send}
            onClick={() => {
              nav.hide();
              confirm.show();
            }}
          >
            {t('national.runner.reviewSubmit')}
          </Button>
        }
      >
        <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-caption text-ink2" aria-label={t('national.runner.legend.title')}>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded-[5px] bg-navy" aria-hidden />
            {t('national.runner.legend.answered')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded-[5px] border border-line2 bg-surface" aria-hidden />
            {t('national.runner.legend.unanswered')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Flag size={14} className="text-warning-ink" fill="currentColor" aria-hidden />
            {t('national.runner.legend.flagged')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded-[5px] border-2 border-orange bg-surface" aria-hidden />
            {t('national.runner.legend.current')}
          </li>
        </ul>
        <div className="grid grid-cols-5 gap-2.5">
          {attempt.questionIds.map((id, i) => {
            const isAnswered = attempt.answers[id] != null;
            const isFlagged = attempt.flagged.includes(id);
            const isCurrent = i === index;
            const label = [t('national.runner.questionN', { n: i + 1 }), t(isAnswered ? 'national.runner.legend.answered' : 'national.runner.legend.unanswered'), isFlagged ? t('national.runner.legend.flagged') : null, isCurrent ? t('national.runner.legend.current') : null].filter(Boolean).join(' · ');
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => {
                  go(i);
                  nav.hide();
                }}
                className={cn(
                  'press tnum relative grid h-12 place-items-center rounded-ctl border text-body font-bold',
                  isAnswered ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface text-ink2',
                  isCurrent && 'outline outline-2 outline-offset-2 outline-orange',
                )}
              >
                {i + 1}
                {isFlagged && <Flag size={11} className={cn('absolute end-1 top-1', isAnswered ? 'text-orange' : 'text-warning-ink')} fill="currentColor" aria-hidden />}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Attempt status */}
      <BottomSheet open={status.open} onClose={status.hide} title={t('national.runner.status')}>
        <div className="space-y-3">
          <ListGroup>
            <KeyValue label={t('common.timeLeft')} value={<span className="tnum">{fmt.clock(left)}</span>} />
            <KeyValue label={t('national.runner.legend.answered')} value={<span className="tnum">{t('national.runner.nOfTotal', { n: answered, total })}</span>} />
            <KeyValue label={t('national.runner.legend.unanswered')} value={<span className="tnum">{unanswered}</span>} />
            <KeyValue label={t('national.runner.legend.flagged')} value={<span className="tnum">{attempt.flagged.length}</span>} />
            <KeyValue label={t('national.result.hints')} value={<span className="tnum">{attempt.hints.length}</span>} />
            <KeyValue label={t('national.runner.startedAt')} value={<span className="tnum">{fmt.time(attempt.startedAt)}</span>} />
            {attempt.deadline && <KeyValue label={t('national.runner.endsAt')} value={<span className="tnum">{fmt.time(attempt.deadline)}</span>} />}
            <KeyValue
              label={t('national.runner.lastSave')}
              value={<span className="tnum">{attempt.savedAt ? t('national.runner.lastSaveValue', { n: attempt.clientSeq, time: fmt.time(attempt.savedAt) }) : t('national.runner.noSaveYet')}</span>}
            />
          </ListGroup>
          <Notice tone={offline ? 'warning' : 'info'} icon={offline ? CloudOff : undefined}>
            {offline ? t('national.runner.offlineNote') : t('national.runner.statusNote')}
          </Notice>
        </div>
      </BottomSheet>

      {/* Hint */}
      <BottomSheet open={hint.open} onClose={hint.hide} title={t('national.runner.hintTitle', { n: index + 1 })}>
        {hintUsed ? (
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-card bg-tint-amber p-4 text-warning-ink">
              <Lightbulb size={18} className="mt-0.5" aria-hidden />
              <p className="auto-dir min-w-0 flex-1 text-body text-ink">{L(question.hint)}</p>
            </div>
            <p className="tnum text-caption text-ink3">{t('national.runner.hintCounted', { n: attempt.hints.length })}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-body text-ink2">{t('national.runner.hintIntro')}</p>
            <Button block variant="tonal" icon={Lightbulb} onClick={() => recordHint(attempt.id, questionId)}>
              {t('national.runner.showHint')}
            </Button>
          </div>
        )}
      </BottomSheet>

      {/* Leave — the clock keeps running */}
      <Dialog
        open={leave.open}
        onClose={leave.hide}
        icon={LogOut}
        tone="danger"
        title={t('national.runner.leaveTitle')}
        body={t('national.runner.leaveBody', { time: fmt.clock(left) })}
        confirmLabel={t('national.runner.leaveConfirm')}
        cancelLabel={t('national.runner.keepWorking')}
        onConfirm={() => navigate(`/national/exams/${exam.id}`, { replace: true })}
      />

      {/* Submit */}
      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        icon={Send}
        title={t('national.runner.submitTitle')}
        body={unanswered > 0 ? t('national.runner.submitBodyOpen', { n: unanswered }) : t('national.runner.submitBodyDone')}
        confirmLabel={t('national.runner.submit')}
        cancelLabel={t('national.runner.keepWorking')}
        onConfirm={() => submit.run()}
        loading={submit.pending}
      >
        <div className="space-y-2">
          <div className="flex rounded-card bg-sunken text-center">
            {[
              { n: answered, label: t('national.runner.legend.answered') },
              { n: unanswered, label: t('national.runner.legend.unanswered') },
              { n: attempt.flagged.length, label: t('national.runner.legend.flagged') },
            ].map((x) => (
              <div key={x.label} className="min-w-0 flex-1 px-1 py-2.5">
                <p className="tnum text-heading font-bold text-ink">{x.n}</p>
                <p className="truncate text-micro text-ink3">{x.label}</p>
              </div>
            ))}
          </div>
          {firstUnanswered >= 0 && (
            <Button
              block
              size="sm"
              variant="ghost"
              disabled={submit.pending}
              onClick={() => {
                confirm.hide();
                go(firstUnanswered);
              }}
            >
              {t('national.runner.goUnanswered')}
            </Button>
          )}
        </div>
      </Dialog>
    </div>
  );
}
