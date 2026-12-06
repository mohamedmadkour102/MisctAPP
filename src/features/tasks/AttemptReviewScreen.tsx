import { Fragment, useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, ClipboardCheck, Minus, X } from 'lucide-react';
import { Badge, Button, Divider, EmptyState, NavBar, Screen, Segmented, SkeletonCards, StateSwitch, useBack, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { isAnswered } from '@/lib/scoring';
import { useDb } from '@/state/db';
import { runnerPath } from './AttemptResultScreen';
import { attemptRef } from './logic';
import { Explanation, QuestionReview } from './questions';

type Filter = 'all' | 'incorrect';

/** /learning/attempt/:attemptId/review — every question with the learner's answer, the key and the explanation. */
export function AttemptReviewScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { attemptId = '' } = useParams();
  const [params] = useSearchParams();
  const attempt = useDb((s) => s.attempts[attemptId]);
  const ref = useDb((s) => (attempt ? attemptRef(s, attempt) : undefined));
  const screen = useScreenState('tasks.review');
  const [filter, setFilter] = useState<Filter>('all');
  const resultPath = `/learning/attempt/${attemptId}`;
  const goBack = useBack(resultPath);
  const target = Number(params.get('q')) || 0;

  // Opened from the per-question strip: jump to that question once the list is on screen.
  useEffect(() => {
    if (screen.state !== 'ready' || !target) return;
    document.getElementById(`review-q-${target}`)?.scrollIntoView({ block: 'start' });
  }, [screen.state, target]);

  if (!attempt || !ref) {
    return (
      <Screen bar={<NavBar title={t('tasks.review.title')} fallback="/learning/tasks" />}>
        <EmptyState icon={ClipboardCheck} title={t('tasks.result.notFoundTitle')} body={t('tasks.result.notFoundBody')} actionLabel={t('tasks.backToTasks')} onAction={() => navigate('/learning/tasks', { replace: true })} />
      </Screen>
    );
  }
  if (attempt.status === 'inProgress') return <Navigate replace to={runnerPath(attempt.kind, attempt.refId)} />;

  const rows = ref.questions.map((q, i) => ({ q, n: i + 1, ok: attempt.results?.[q.id] ?? false, answer: attempt.answers[q.id] }));
  const wrong = rows.filter((r) => !r.ok);
  const shown = filter === 'incorrect' ? wrong : rows;

  return (
    <Screen bar={<NavBar title={t('tasks.review.title')} subtitle={L(ref.title)} fallback={resultPath} />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        <section className="space-y-3">
          <p className="tnum text-body text-ink2">
            {t('tasks.review.summary', { correct: attempt.correctCount ?? rows.length - wrong.length, total: rows.length, percent: fmt.pct(attempt.scorePercent ?? 0) })}
          </p>
          <Segmented<Filter>
            className="w-full"
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: t('tasks.review.filterAll', { n: rows.length }) },
              { value: 'incorrect', label: t('tasks.review.filterIncorrect', { n: wrong.length }) },
            ]}
          />
        </section>

        {shown.length === 0 ? (
          <EmptyState icon={CheckCircle2} title={t('tasks.review.noneWrongTitle')} body={t('tasks.review.noneWrongBody')} actionLabel={t('tasks.review.showAll')} onAction={() => setFilter('all')} />
        ) : (
          <div className="space-y-6">
            {shown.map(({ q, n, ok, answer }, i) => {
              const skipped = !isAnswered(q, answer);
              return (
                <Fragment key={q.id}>
                  {i > 0 && <Divider />}
                  <article id={`review-q-${n}`} className="scroll-mt-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="overline">{t('tasks.review.questionN', { n, type: t(`tasks.q.type.${q.type}`) })}</p>
                      <Badge tone={ok ? 'success' : skipped ? 'warning' : 'danger'} icon={ok ? Check : skipped ? Minus : X}>
                        {t(ok ? 'tasks.review.correct' : skipped ? 'tasks.review.skipped' : 'tasks.review.incorrect')}
                      </Badge>
                    </div>
                    <h3 className="auto-dir text-body font-semibold leading-relaxed text-ink">{L(q.stem)}</h3>
                    <QuestionReview question={q} answer={answer} />
                    <Explanation question={q} />
                    <p className="tnum text-caption text-ink3">{t('tasks.review.pointsEarned', { earned: ok ? q.points : 0, total: q.points })}</p>
                  </article>
                </Fragment>
              );
            })}
          </div>
        )}

        <Button variant="outline" block onClick={goBack}>
          {t('tasks.review.backToResult')}
        </Button>
      </StateSwitch>
    </Screen>
  );
}
