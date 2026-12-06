import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, ListChecks, ListFilter, Target } from 'lucide-react';
import { Badge, BottomSheet, ChevronEnd, Chip, ChipRow, EmptyState, NavBar, Notice, Screen, SkeletonCards, StateSwitch, useDisclosure, useScreenState } from '@/components';
import { useL, useT } from '@/i18n';
import type { ExamType, NSubjectId } from '../data';
import { answeredCount, examStatus, examsForTrack, type ExamStatus } from '../logic';
import { useNational } from '../store';
import { PassBadge, RadioRow, ResumeBanner, SubjectTile, useInsights, useSubjectName } from '../ui';

type TypeFilter = 'all' | ExamType;
type SubjectFilter = 'all' | 'mixed' | NSubjectId;
const types: TypeFilter[] = ['all', 'diagnostic', 'mock', 'chapter'];

function ExamCard({ status, onOpen }: { status: ExamStatus; onOpen: () => void }) {
  const t = useT();
  const L = useL();
  const subjectName = useSubjectName();
  const { exam, inProgress, best, attemptsLeft } = status;
  return (
    <button type="button" onClick={onOpen} className="press block w-full rounded-card border border-line bg-surface p-4 text-start active:bg-sunken">
      <span className="flex items-start gap-3">
        <SubjectTile subject={exam.subjectId} />
        <span className="min-w-0 flex-1">
          <span className="auto-dir block text-body font-semibold text-ink">{L(exam.title)}</span>
          <span className="mt-0.5 block truncate text-caption text-ink3">
            {subjectName(exam.subjectId)} · {t(`national.type.${exam.type}`)}
          </span>
        </span>
        <ChevronEnd className="mt-1" />
      </span>
      <span className="tnum mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-ink2">
        <span className="inline-flex items-center gap-1.5">
          <Clock size={14} className="text-ink3" aria-hidden />
          {t('common.minutesShort', { n: exam.durationMin })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ListChecks size={14} className="text-ink3" aria-hidden />
          {t('common.questionsCount', { count: exam.questionIds.length })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Target size={14} className="text-ink3" aria-hidden />
          {t('national.passMarkN', { n: exam.passMark })}
        </span>
      </span>
      <span className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {inProgress ? (
          <>
            <Badge tone="warning" dot pulse>
              {t('national.status.inProgress')}
            </Badge>
            <span className="tnum text-caption text-ink2">{t('national.answeredOf', { n: answeredCount(inProgress), total: inProgress.questionIds.length })}</span>
          </>
        ) : best != null ? (
          <>
            <PassBadge passed={best >= exam.passMark} />
            <span className="tnum text-caption font-semibold text-ink">{t('national.exams.best', { n: best })}</span>
          </>
        ) : (
          <Badge tone="neutral">{t('national.status.notStarted')}</Badge>
        )}
        <span className="tnum ms-auto text-caption text-ink3">{attemptsLeft > 0 ? t('national.exams.attemptsLeft', { n: attemptsLeft }) : t('national.exams.noAttemptsLeft')}</span>
      </span>
    </button>
  );
}

export function NationalExams() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('national.exams');
  const subjectName = useSubjectName();
  const profile = useNational((s) => s.profile);
  const attempts = useNational((s) => s.attempts);
  const ins = useInsights();
  const [type, setType] = useState<TypeFilter>('all');
  const [subject, setSubject] = useState<SubjectFilter>('all');
  const picker = useDisclosure();

  const all = useMemo(() => examsForTrack(profile.track).map((e) => examStatus(attempts, e)), [profile.track, attempts]);
  const subjectsWithExams = useMemo(() => [...new Set(all.map((s) => s.exam.subjectId).filter((x): x is NSubjectId => !!x))], [all]);
  const list = all.filter((s) => (type === 'all' || s.exam.type === type) && (subject === 'all' || (subject === 'mixed' ? !s.exam.subjectId : s.exam.subjectId === subject)));
  const subjectLabel = subject === 'all' ? t('national.exams.anySubject') : subject === 'mixed' ? t('national.allSubjects') : subjectName(subject);

  return (
    <Screen bar={<NavBar title={t('national.exams.title')} fallback="/national" />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={4} />} empty={<EmptyState icon={ClipboardList} title={t('national.exams.emptyTitle')} body={t('national.exams.emptyBody')} />}>
        {ins.active && <ResumeBanner attempt={ins.active} />}

        <section className="space-y-3">
          <ChipRow>
            <Chip icon={ListFilter} selected={subject !== 'all'} onClick={picker.show}>
              {subjectLabel}
            </Chip>
            {types.map((x) => (
              <Chip key={x} selected={type === x} onClick={() => setType(x)} count={x === 'all' ? undefined : all.filter((s) => s.exam.type === x).length}>
                {x === 'all' ? t('national.exams.allTypes') : t(`national.type.${x}`)}
              </Chip>
            ))}
          </ChipRow>

          {profile.track === 'literary' && <Notice tone="info">{t('national.exams.literaryNote')}</Notice>}

          {list.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={t('national.exams.noMatchTitle')}
              body={t('national.exams.noMatchBody')}
              actionLabel={t('national.exams.clearFilters')}
              onAction={() => {
                setType('all');
                setSubject('all');
              }}
            />
          ) : (
            list.map((s) => <ExamCard key={s.exam.id} status={s} onOpen={() => navigate(`/national/exams/${s.exam.id}`)} />)
          )}
        </section>
      </StateSwitch>

      <BottomSheet open={picker.open} onClose={picker.hide} title={t('national.exams.subjectPicker')} padded={false}>
        <div role="radiogroup" aria-label={t('national.exams.subjectPicker')} className="divide-y divide-line pb-2">
          <RadioRow
            selected={subject === 'all'}
            onSelect={() => {
              setSubject('all');
              picker.hide();
            }}
            title={t('national.exams.anySubject')}
          />
          <RadioRow
            selected={subject === 'mixed'}
            leading={<SubjectTile size={36} />}
            onSelect={() => {
              setSubject('mixed');
              picker.hide();
            }}
            title={t('national.allSubjects')}
          />
          {subjectsWithExams.map((id) => (
            <RadioRow
              key={id}
              selected={subject === id}
              leading={<SubjectTile subject={id} size={36} />}
              onSelect={() => {
                setSubject(id);
                picker.hide();
              }}
              title={subjectName(id)}
            />
          ))}
        </div>
      </BottomSheet>
    </Screen>
  );
}
