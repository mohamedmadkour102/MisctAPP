import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, CircleHelp, ClipboardList, Crosshair, Flag, Lightbulb, MessagesSquare, XCircle } from 'lucide-react';
import { Badge, Button, Chip, ChipRow, EmptyState, NavBar, QuizOption, Screen, SkeletonCards, StateSwitch, useScreenState, type OptionState } from '@/components';
import { useL, useT } from '@/i18n';
import { MARKER_KEYS, chapterById, questionById } from '../data';
import { attemptTitle } from '../logic';
import { useNational } from '../store';
import { SubjectTile, resultLink } from '../ui';

type Filter = 'all' | 'incorrect' | 'flagged';

export function AttemptReview() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const { attemptId = '' } = useParams();
  const screen = useScreenState('national.review');
  const attempt = useNational((s) => s.attempts[attemptId]);
  const [filter, setFilter] = useState<Filter>('all');

  if (!attempt) {
    return (
      <Screen bar={<NavBar title={t('national.review.title')} fallback="/national/history" />}>
        <EmptyState icon={ClipboardList} title={t('national.runner.missingTitle')} body={t('national.runner.missingBody')} actionLabel={t('national.exam.backToExams')} onAction={() => navigate('/national/exams', { replace: true })} />
      </Screen>
    );
  }
  if (attempt.status !== 'submitted' || !attempt.result) return <Navigate to={`/national/attempt/${attempt.id}`} replace />;

  const result = attempt.result;
  const items = attempt.questionIds.map((id, i) => ({ id, n: i + 1, question: questionById[id], given: attempt.answers[id] as number | undefined, ok: !!result.results[id], flagged: attempt.flagged.includes(id), hint: attempt.hints.includes(id) }));
  const counts: Record<Filter, number> = { all: items.length, incorrect: items.filter((x) => !x.ok).length, flagged: items.filter((x) => x.flagged).length };
  const list = items.filter((x) => (filter === 'incorrect' ? !x.ok : filter === 'flagged' ? x.flagged : true));

  return (
    <Screen bar={<NavBar title={t('national.review.title')} subtitle={L(attemptTitle(attempt))} fallback={resultLink(attempt.id)} />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        <ChipRow className="!py-0">
          {(['all', 'incorrect', 'flagged'] as Filter[]).map((x) => (
            <Chip key={x} selected={filter === x} onClick={() => setFilter(x)} count={counts[x]}>
              {t(`national.review.filter.${x}`)}
            </Chip>
          ))}
        </ChipRow>

        {list.length === 0 ? (
          <EmptyState
            icon={filter === 'incorrect' ? CheckCircle2 : Flag}
            title={t(filter === 'incorrect' ? 'national.review.noIncorrectTitle' : 'national.review.noFlaggedTitle')}
            body={t(filter === 'incorrect' ? 'national.review.noIncorrectBody' : 'national.review.noFlaggedBody')}
            actionLabel={t('national.review.showAll')}
            onAction={() => setFilter('all')}
          />
        ) : (
          list.map(({ id, n, question, given, ok, flagged, hint }) => {
            const chapter = chapterById[question.chapterId];
            return (
              <article key={id} className="space-y-3 border-b border-line pb-6 last:border-b-0 last:pb-0">
                <header className="flex flex-wrap items-center gap-2">
                  <h2 className="overline tnum me-auto">{t('national.runner.questionN', { n })}</h2>
                  {flagged && (
                    <Badge tone="warning" icon={Flag}>
                      {t('national.runner.legend.flagged')}
                    </Badge>
                  )}
                  {hint && (
                    <Badge tone="neutral" icon={Lightbulb}>
                      {t('national.review.hintUsed')}
                    </Badge>
                  )}
                  {given == null ? (
                    <Badge tone="neutral" icon={CircleHelp}>
                      {t('national.review.notAnswered')}
                    </Badge>
                  ) : ok ? (
                    <Badge tone="success" icon={CheckCircle2}>
                      {t('national.review.correct')}
                    </Badge>
                  ) : (
                    <Badge tone="danger" icon={XCircle}>
                      {t('national.review.incorrect')}
                    </Badge>
                  )}
                </header>

                <div className="flex items-center gap-2">
                  <SubjectTile subject={question.subjectId} size={28} />
                  <span className="auto-dir min-w-0 truncate text-caption font-medium text-ink2">
                    {t(`common.subject.${question.subjectId}`)} · {L(chapter.title)}
                  </span>
                </div>

                <p className="auto-dir text-body font-semibold leading-relaxed text-ink">{L(question.stem)}</p>

                <div className="space-y-2">
                  {question.options.map((o, i) => {
                    const state: OptionState = i === question.answer ? (given === i ? 'correct' : 'missed') : given === i ? 'wrong' : 'idle';
                    return <QuizOption key={i} marker={t(MARKER_KEYS[i])} label={L(o)} state={state} disabled />;
                  })}
                </div>

                <p className="text-caption text-ink2">
                  {given == null ? t('national.review.yourAnswerNone') : t('national.review.yourAnswer', { x: t(MARKER_KEYS[given]) })} · {t('national.review.correctAnswer', { x: t(MARKER_KEYS[question.answer]) })}
                </p>

                <div className="rounded-card bg-sunken p-3.5">
                  <p className="overline">{t('national.review.explanation')}</p>
                  <p className="auto-dir mt-1.5 text-body leading-relaxed text-ink">{L(question.explanation)}</p>
                </div>

                <div className="-ms-2 flex flex-wrap gap-1">
                  <Button size="sm" variant="ghost" icon={Crosshair} onClick={() => navigate(`/national/practice/${question.chapterId}`)}>
                    {t('national.review.practise')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={MessagesSquare} onClick={() => navigate(`/national/threads?compose=1&attempt=${attempt.id}&question=${id}`)}>
                    {t('national.review.ask')}
                  </Button>
                </div>
              </article>
            );
          })
        )}
      </StateSwitch>
    </Screen>
  );
}
