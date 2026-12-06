import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ClipboardList, Crosshair, History as HistoryIcon, Zap, type LucideIcon } from 'lucide-react';
import { Badge, Button, Chip, ChipRow, EmptyState, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { NAttempt, NMode } from '../data';
import { answeredCount, attemptTitle } from '../logic';
import { markAllNudgesRead, useNational } from '../store';
import { NudgeCard, PassBadge, resultLink, sortNudges, useInsights } from '../ui';

type Filter = 'all' | NMode;
const modeIcon: Record<NMode, LucideIcon> = { exam: ClipboardList, practice: Crosshair, challenge: Zap };
const modeTone: Record<NMode, 'navy' | 'orange' | 'amber'> = { exam: 'navy', practice: 'orange', challenge: 'amber' };

const openLink = (a: NAttempt) => (a.mode === 'exam' ? `/national/attempt/${a.id}` : a.mode === 'practice' ? `/national/practice/${a.chapterId}` : '/national/challenge');

/** /national/history — every exam, practice set and challenge, newest first. */
export function AttemptHistory() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('national.history');
  const attempts = useNational((s) => s.attempts);
  const ins = useInsights();
  const [filter, setFilter] = useState<Filter>('all');

  const running = Object.values(attempts).filter((a) => a.status === 'inProgress' && (filter === 'all' || a.mode === filter));
  const done = [...ins.submitted].reverse();
  const list = done.filter((a) => filter === 'all' || a.mode === filter);
  const count = (m: NMode) => done.filter((a) => a.mode === m).length;
  const nothing = done.length === 0 && Object.values(attempts).every((a) => a.status !== 'inProgress');

  return (
    <Screen bar={<NavBar title={t('national.history.title')} fallback="/national" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={6} />}>
        {nothing ? (
          <EmptyState icon={HistoryIcon} title={t('national.history.emptyTitle')} body={t('national.history.emptyBody')} actionLabel={t('national.history.emptyAction')} onAction={() => navigate('/national/exams')} />
        ) : (
          <>
            <ChipRow className="!py-0">
              <Chip selected={filter === 'all'} onClick={() => setFilter('all')} count={done.length}>
                {t('common.all')}
              </Chip>
              {(['exam', 'practice', 'challenge'] as NMode[]).map((m) => (
                <Chip key={m} selected={filter === m} onClick={() => setFilter(m)} count={count(m)}>
                  {t(`national.history.mode.${m}`)}
                </Chip>
              ))}
            </ChipRow>

            {running.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title={t('national.history.running')} />
                <ListGroup>
                  {running.map((a) => (
                    <ListRow
                      key={a.id}
                      leading={<IconTile icon={modeIcon[a.mode]} tone={modeTone[a.mode]} />}
                      title={L(attemptTitle(a))}
                      subtitle={<span className="tnum">{t('national.answeredOf', { n: answeredCount(a), total: a.questionIds.length })}</span>}
                      trailing={
                        <Badge tone="warning" dot pulse>
                          {t('national.status.inProgress')}
                        </Badge>
                      }
                      chevron
                      onClick={() => navigate(openLink(a))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            {list.length === 0 ? (
              running.length === 0 && <EmptyState icon={HistoryIcon} title={t('national.history.noneTitle')} body={t('national.history.noneBody')} actionLabel={t('national.review.showAll')} onAction={() => setFilter('all')} />
            ) : (
              <section className="space-y-3">
                <SectionHeader title={t('national.history.completed')} count={list.length} />
                <ListGroup>
                  {list.map((a) => (
                    <ListRow
                      key={a.id}
                      leading={<IconTile icon={modeIcon[a.mode]} tone={modeTone[a.mode]} />}
                      title={L(attemptTitle(a))}
                      subtitle={
                        <span className="tnum">
                          {t(`national.mode.${a.mode}`)} · {fmt.when(a.submittedAt!)} · {fmt.duration(a.result!.durationSec)}
                        </span>
                      }
                      meta={<span className="font-bold text-ink">{fmt.pct(a.result!.percent)}</span>}
                      trailing={a.mode === 'exam' ? <PassBadge passed={a.result!.passed} /> : undefined}
                      chevron
                      onClick={() => navigate(resultLink(a.id))}
                    />
                  ))}
                </ListGroup>
              </section>
            )}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}

/** /national/nudges — every recommendation from the subject teachers, unread first. */
export function Nudges() {
  const t = useT();
  const screen = useScreenState('national.nudges');
  const nudges = useNational((s) => s.nudges);
  const sorted = sortNudges(nudges);
  const unread = nudges.filter((n) => !n.read).length;

  return (
    <Screen bar={<NavBar title={t('national.nudges.title')} fallback="/national" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        {sorted.length === 0 ? (
          <EmptyState icon={Bell} title={t('national.nudges.emptyTitle')} body={t('national.nudges.emptyBody')} />
        ) : (
          <section className="space-y-3">
            <div className="flex min-h-[40px] items-center justify-between gap-3">
              <p className="tnum text-caption text-ink3">{unread > 0 ? t('national.nudges.unreadN', { n: unread }) : t('national.nudges.allRead')}</p>
              {unread > 0 && (
                <Button size="sm" variant="ghost" icon={CheckCheck} className="-me-2" onClick={() => markAllNudgesRead()}>
                  {t('national.nudges.markAll')}
                </Button>
              )}
            </div>
            {sorted.map((n) => (
              <NudgeCard key={n.id} state={n} />
            ))}
          </section>
        )}
      </StateSwitch>
    </Screen>
  );
}
