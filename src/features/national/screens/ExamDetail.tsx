import { useNavigate, useParams } from 'react-router-dom';
import { ClipboardList, Lightbulb, LogOut, Play, Save, Send, TimerOff, type LucideIcon } from 'lucide-react';
import { Badge, Button, Dialog, EmptyState, IconTile, ListGroup, ListRow, NavBar, Notice, Screen, SectionHeader, SkeletonDetail, StateSwitch, StickyFooter, useAction, useDisclosure, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { chapterById, examById, questionById } from '../data';
import { examStatus } from '../logic';
import { startExam, useNational } from '../store';
import { PassBadge, ResumeBanner, Stat, StatStrip, StepDot, SubjectTile, resultLink, useInsights, useSubjectName } from '../ui';

const rules: { icon: LucideIcon; key: string }[] = [
  { icon: TimerOff, key: 'timer' },
  { icon: Save, key: 'autosave' },
  { icon: Lightbulb, key: 'hints' },
  { icon: LogOut, key: 'leave' },
  { icon: Send, key: 'auto' },
];

export function ExamDetail() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { examId = '' } = useParams();
  const screen = useScreenState('national.exam');
  const subjectName = useSubjectName();
  const attempts = useNational((s) => s.attempts);
  const ins = useInsights();
  const confirm = useDisclosure();
  const exam = examById[examId];
  const start = useAction(() => startExam(examId));

  if (!exam) {
    return (
      <Screen bar={<NavBar title={t('national.exams.title')} fallback="/national/exams" />}>
        <EmptyState icon={ClipboardList} title={t('national.exam.missingTitle')} body={t('national.exam.missingBody')} actionLabel={t('national.exam.backToExams')} onAction={() => navigate('/national/exams', { replace: true })} />
      </Screen>
    );
  }

  const status = examStatus(attempts, exam);
  const otherActive = ins.active && ins.active.examId !== exam.id ? ins.active : undefined;
  const chapterIds = [...new Set(exam.questionIds.map((id) => questionById[id].chapterId))];
  const canStart = !status.inProgress && !otherActive && status.attemptsLeft > 0;

  const begin = async () => {
    const id = await start.run();
    confirm.hide();
    if (id) navigate(`/national/attempt/${id}`);
  };

  return (
    <Screen
      bar={<NavBar title={t(`national.type.${exam.type}`)} fallback="/national/exams" />}
      footer={
        status.inProgress ? undefined : (
          <StickyFooter>
            <Button block icon={Play} disabled={!canStart} onClick={confirm.show}>
              {status.attemptsLeft <= 0 ? t('national.exams.noAttemptsLeft') : status.submitted.length ? t('national.exam.startAgain') : t('national.exam.start')}
            </Button>
          </StickyFooter>
        )
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section>
          <div className="flex items-start gap-3">
            <SubjectTile subject={exam.subjectId} size={48} />
            <div className="min-w-0 flex-1">
              <h2 className="auto-dir text-title font-bold text-ink">{L(exam.title)}</h2>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="navy">{t(`national.type.${exam.type}`)}</Badge>
                <Badge tone="neutral">{subjectName(exam.subjectId)}</Badge>
              </div>
            </div>
          </div>
          <p className="mt-3 text-body text-ink2">{L(exam.description)}</p>
        </section>

        <StatStrip>
          <Stat value={exam.questionIds.length} label={t('national.exam.questions')} />
          <Stat value={exam.durationMin} label={t('national.exam.minutes')} />
          <Stat value={fmt.pct(exam.passMark)} label={t('national.exam.passMark')} />
          <Stat value={`${status.submitted.length + (status.inProgress ? 1 : 0)}/${exam.maxAttempts}`} label={t('national.exam.attempts')} />
        </StatStrip>

        {status.inProgress && <ResumeBanner attempt={status.inProgress} />}
        {otherActive && (
          <Notice
            tone="warning"
            title={t('national.exam.otherActiveTitle')}
            action={
              <Button size="sm" variant="outline" onClick={() => navigate(`/national/attempt/${otherActive.id}`)}>
                {t('common.resume')}
              </Button>
            }
          >
            {t('national.exam.otherActiveBody', { exam: L(examById[otherActive.examId ?? '']?.title) })}
          </Notice>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('national.exam.covers')} />
          <div className="flex flex-wrap gap-2">
            {chapterIds.map((id) => (
              <span key={id} className="auto-dir rounded-full border border-line2 bg-surface px-3 py-1.5 text-caption font-medium text-ink2">
                {L(chapterById[id].title)}
              </span>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.exam.instructions')} />
          <ol className="space-y-3">
            {exam.instructions.map((line, i) => (
              <li key={i} className="flex items-start gap-3">
                <StepDot n={i + 1} />
                <span className="auto-dir min-w-0 flex-1 pt-0.5 text-body text-ink">{L(line)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.exam.rules')} />
          <ListGroup>
            {rules.map((r) => (
              <ListRow key={r.key} leading={<IconTile icon={r.icon} tone="slate" size={36} />} title={t(`national.exam.rule.${r.key}.title`)} subtitle={t(`national.exam.rule.${r.key}.body`)} titleClassName="whitespace-normal" />
            ))}
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.exam.previous')} count={status.submitted.length || undefined} />
          {status.submitted.length === 0 ? (
            <p className="text-caption text-ink3">{t('national.exam.noPrevious')}</p>
          ) : (
            <ListGroup>
              {status.submitted.map((a, i) => (
                <ListRow
                  key={a.id}
                  title={t('national.exam.attemptN', { n: status.submitted.length - i })}
                  subtitle={`${fmt.when(a.submittedAt!)} · ${fmt.duration(a.result!.durationSec)}`}
                  meta={<span className="font-bold text-ink">{fmt.pct(a.result!.percent)}</span>}
                  trailing={<PassBadge passed={a.result!.passed} />}
                  chevron
                  onClick={() => navigate(resultLink(a.id))}
                />
              ))}
            </ListGroup>
          )}
        </section>
      </StateSwitch>

      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        icon={Play}
        title={t('national.exam.confirmTitle')}
        body={t('national.exam.confirmBody', { min: exam.durationMin, q: exam.questionIds.length })}
        confirmLabel={t('national.exam.confirmStart')}
        cancelLabel={t('national.exam.notNow')}
        onConfirm={begin}
        loading={start.pending}
      />
    </Screen>
  );
}
