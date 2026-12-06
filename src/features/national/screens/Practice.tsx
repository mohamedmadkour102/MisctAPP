import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Crosshair, Lightbulb, XCircle } from 'lucide-react';
import { Badge, Button, EmptyState, NavBar, QuizOption, Screen, SkeletonDetail, StickyFooter, cn, type OptionState } from '@/components';
import { useL, useT } from '@/i18n';
import { MARKER_KEYS, chapterById, questionById, type NAttempt } from '../data';
import { recordHint, saveAnswer, setAttemptIndex, startPractice, submitAttempt, useNational } from '../store';
import { SubjectTile, resultLink } from '../ui';

/** /national/practice/:chapterId — five untimed questions with feedback after each answer. */
export function GapPractice() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const { chapterId = '' } = useParams();
  const chapter = chapterById[chapterId];
  const open = useNational((s) => Object.values(s.attempts).find((a) => a.mode === 'practice' && a.chapterId === chapterId && a.status === 'inProgress'));
  const finished = useRef(false);

  // Opens a new set, or picks up the one left unfinished.
  useEffect(() => {
    if (chapter && !open && !finished.current) startPractice(chapterId);
  }, [chapter, open, chapterId]);

  const bar = <NavBar title={t('national.practice.title')} subtitle={chapter ? L(chapter.title) : undefined} fallback="/national/gaps" />;

  if (!chapter) {
    return (
      <Screen bar={bar}>
        <EmptyState icon={Crosshair} title={t('national.practice.missingTitle')} body={t('national.practice.missingBody')} actionLabel={t('national.practice.toGaps')} onAction={() => navigate('/national/gaps', { replace: true })} />
      </Screen>
    );
  }
  if (!open) {
    return (
      <Screen bar={bar}>
        <SkeletonDetail />
      </Screen>
    );
  }
  return (
    <PracticeSet
      attempt={open}
      bar={bar}
      onFinish={() => {
        finished.current = true;
        submitAttempt(open.id);
        navigate(resultLink(open.id), { replace: true });
      }}
    />
  );
}

function PracticeSet({ attempt, bar, onFinish }: { attempt: NAttempt; bar: ReactNode; onFinish: () => void }) {
  const t = useT();
  const L = useL();
  const total = attempt.questionIds.length;
  const index = Math.min(attempt.index, total - 1);
  const questionId = attempt.questionIds[index];
  const question = questionById[questionId];
  const given = attempt.answers[questionId] as number | undefined;
  const checked = given != null;
  const hintShown = attempt.hints.includes(questionId);
  const [pick, setPick] = useState<number | null>(null);

  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    setPick(null);
    top.current?.scrollIntoView({ block: 'end' });
  }, [questionId]);

  const correct = checked && given === question.answer;
  const last = index === total - 1;
  const stateOf = (i: number): OptionState => {
    if (!checked) return pick === i ? 'selected' : 'idle';
    if (i === question.answer) return given === i ? 'correct' : 'missed';
    return given === i ? 'wrong' : 'idle';
  };

  return (
    <Screen
      bar={bar}
      footer={
        <StickyFooter>
          {checked ? (
            <Button block iconEnd={ArrowRight} flipIcon onClick={() => (last ? onFinish() : setAttemptIndex(attempt.id, index + 1))}>
              {last ? t('national.practice.summary') : t('national.practice.next')}
            </Button>
          ) : (
            <Button block disabled={pick == null} onClick={() => pick != null && saveAnswer(attempt.id, questionId, pick)}>
              {t('national.practice.check')}
            </Button>
          )}
        </StickyFooter>
      }
    >
      {/* Where the learner is in the set — one segment per question, coloured once answered */}
      <section ref={top}>
        <div className="flex items-center justify-between gap-3">
          <p className="tnum text-caption font-semibold text-ink2">{t('national.runner.questionOf', { n: index + 1, total })}</p>
          <Badge tone="neutral">{t('national.practice.untimed')}</Badge>
        </div>
        <div className="mt-2 flex gap-1.5" role="img" aria-label={t('national.runner.questionOf', { n: index + 1, total })}>
          {attempt.questionIds.map((id, i) => {
            const a = attempt.answers[id];
            return <span key={id} className={cn('h-1.5 flex-1 rounded-full', a == null ? (i === index ? 'bg-navy' : 'bg-line') : a === questionById[id].answer ? 'bg-success' : 'bg-danger')} />;
          })}
        </div>
      </section>

      <section key={questionId} className="space-y-5 animate-fade-in">
        <div className="flex items-center gap-2.5">
          <SubjectTile subject={question.subjectId} size={36} />
          <div className="min-w-0 flex-1">
            <p className="auto-dir truncate text-caption font-semibold text-ink">{L(chapterById[question.chapterId].title)}</p>
            <p className="truncate text-micro text-ink3">
              {t(`common.subject.${question.subjectId}`)} · {t(`national.difficulty.${question.difficulty}`)}
            </p>
          </div>
        </div>

        <h2 className="auto-dir text-heading font-semibold leading-relaxed text-ink">{L(question.stem)}</h2>

        <div role="radiogroup" aria-label={t('national.runner.options')} className="space-y-2.5">
          {question.options.map((o, i) => (
            <QuizOption key={i} marker={t(MARKER_KEYS[i])} label={L(o)} state={stateOf(i)} disabled={checked} onClick={() => setPick(i)} />
          ))}
        </div>

        {checked ? (
          <div className={cn('rounded-card p-4', correct ? 'bg-tint-green' : 'bg-tint-red')} role="status">
            <p className={cn('flex items-center gap-2 text-body font-bold', correct ? 'text-success-ink' : 'text-danger-ink')}>
              {correct ? <CheckCircle2 size={18} aria-hidden /> : <XCircle size={18} aria-hidden />}
              {correct ? t('national.practice.correct') : t('national.practice.incorrect', { x: t(MARKER_KEYS[question.answer]) })}
            </p>
            <p className="auto-dir mt-2 text-body leading-relaxed text-ink">{L(question.explanation)}</p>
          </div>
        ) : hintShown ? (
          <div className="flex items-start gap-3 rounded-card bg-tint-amber p-4 text-warning-ink">
            <Lightbulb size={18} className="mt-0.5" aria-hidden />
            <p className="auto-dir min-w-0 flex-1 text-body text-ink">{L(question.hint)}</p>
          </div>
        ) : (
          <Button variant="ghost" size="sm" icon={Lightbulb} className="-ms-2" onClick={() => recordHint(attempt.id, questionId)}>
            {t('national.runner.showHint')}
          </Button>
        )}
      </section>
    </Screen>
  );
}
