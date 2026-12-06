import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, PlayCircle, SearchX } from 'lucide-react';
import { Badge, Button, ChevronEnd, Chip, ChipRow, EmptyState, ListGroup, NavBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, cn, useScreenState, type BadgeTone } from '@/components';
import type { LiveSession } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useAttendanceSummary } from '@/state/selectors';
import { FigureStrip, groupByMonth, useMinutesLabel } from './shared';

type Mark = 'present' | 'partial' | 'absent';
type Filter = 'all' | Mark;

const markTone: Record<Mark, BadgeTone> = { present: 'success', partial: 'warning', absent: 'danger' };
const markFill: Record<Mark, string> = { present: 'bg-success', partial: 'bg-warning', absent: 'bg-danger' };
const marks: Mark[] = ['present', 'partial', 'absent'];

/** The same set attendanceSummary() counts: finished or missed sessions with an attendance record. */
const isRecorded = (s: LiveSession) => (s.status === 'ended' || s.status === 'missed') && !!s.attendance;
const markOf = (s: LiveSession): Mark => s.attendance?.status ?? 'absent';

export function AttendanceScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const minutesLabel = useMinutesLabel();
  const navigate = useNavigate();
  const screen = useScreenState('progress.attendance');
  const sessionsById = useDb((s) => s.sessions);
  const courses = useDb((s) => s.courses);
  const summary = useAttendanceSummary();
  const [filter, setFilter] = useState<Filter>('all');

  const sessions = useMemo(
    () =>
      Object.values(sessionsById)
        .filter(isRecorded)
        .sort((a, b) => (a.startsAt < b.startsAt ? 1 : -1)),
    [sessionsById],
  );
  const visible = useMemo(() => (filter === 'all' ? sessions : sessions.filter((s) => markOf(s) === filter)), [sessions, filter]);
  const groups = useMemo(() => groupByMonth(visible, (s) => s.startsAt), [visible]);
  const counts: Record<Mark, number> = { present: summary.present, partial: summary.partial, absent: summary.absent };

  const empty = <EmptyState icon={CalendarCheck} title={t('progress.attendance.emptyTitle')} body={t('progress.attendance.emptyBody')} actionLabel={t('progress.attendance.emptyAction')} onAction={() => navigate('/learning/live')} />;

  return (
    <Screen bar={<NavBar title={t('progress.attendance.title')} fallback="/progress" />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-16 w-1/2" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-[68px] w-full rounded-card" />
            <SkeletonList rows={4} avatar={false} />
          </div>
        }
        empty={empty}
      >
        {sessions.length === 0 ? (
          empty
        ) : (
          <>
            {/* Summary */}
            <section className="space-y-3">
              <div>
                <p className="overline">{t('progress.attendance.rate')}</p>
                <p className="tnum mt-0.5 text-hero font-bold text-ink">{fmt.pct(summary.rate)}</p>
                <p className="mt-0.5 text-caption text-ink3">{t('progress.attendance.rule')}</p>
              </div>

              <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-line" role="img" aria-label={t('progress.attendance.barLabel', { present: summary.present, partial: summary.partial, absent: summary.absent })}>
                {marks.map((m) => (counts[m] > 0 ? <span key={m} className={cn('h-full transition-[flex-grow] duration-300', markFill[m])} style={{ flexGrow: counts[m], flexBasis: 0 }} /> : null))}
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink2">
                {marks.map((m) => (
                  <li key={m} className="flex items-center gap-1.5">
                    <span className={cn('h-2.5 w-2.5 rounded-full', markFill[m])} aria-hidden />
                    {t(`common.status.attendance.${m}`)}
                    <span className="tnum font-bold text-ink">{counts[m]}</span>
                  </li>
                ))}
              </ul>

              <FigureStrip
                items={[
                  { label: t('progress.attendance.sessions'), value: summary.total },
                  { label: t('progress.attendance.attended'), value: summary.present + summary.partial },
                  { label: t('progress.attendance.timeInSessions'), value: minutesLabel(summary.minutes) },
                ]}
              />
            </section>

            {/* History */}
            <section className="space-y-3">
              <ChipRow>
                <Chip selected={filter === 'all'} onClick={() => setFilter('all')} count={sessions.length}>
                  {t('common.all')}
                </Chip>
                {marks.map((m) => (
                  <Chip key={m} selected={filter === m} onClick={() => setFilter(m)} count={sessions.filter((s) => markOf(s) === m).length}>
                    {t(`common.status.attendance.${m}`)}
                  </Chip>
                ))}
              </ChipRow>

              {groups.length === 0 ? (
                <EmptyState icon={SearchX} title={t('progress.attendance.filteredEmptyTitle')} body={t('progress.attendance.filteredEmptyBody')} actionLabel={t('progress.attendance.showAll')} onAction={() => setFilter('all')} />
              ) : (
                groups.map((g) => (
                  <div key={g.key} className="space-y-2">
                    <SectionHeader title={fmt.monthYear(g.date)} count={g.rows.length} />
                    <ListGroup>
                      {g.rows.map((s) => {
                        const mark = markOf(s);
                        const minutes = s.attendance?.minutes ?? 0;
                        const offerRecording = mark === 'absent' && !!s.recording;
                        return (
                          <div key={s.id}>
                            <button type="button" onClick={() => navigate(`/learning/live/${s.id}`)} className="press flex w-full items-start gap-3 px-4 py-3 text-start active:bg-sunken">
                              <span className="min-w-0 flex-1">
                                <span className="auto-dir block truncate text-body font-semibold text-ink">{L(s.title)}</span>
                                <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">{L(courses[s.courseId]?.title)}</span>
                                <span className="mt-0.5 block text-caption text-ink3">{fmt.when(s.startsAt)}</span>
                              </span>
                              <span className="flex shrink-0 flex-col items-end gap-1">
                                <Badge tone={markTone[mark]}>{t(`common.status.attendance.${mark}`)}</Badge>
                                <span className="tnum text-micro text-ink3">{t('progress.attendance.minutesOf', { n: minutes, total: s.durationMin })}</span>
                              </span>
                              <ChevronEnd className="mt-0.5" />
                            </button>
                            {offerRecording && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pb-3">
                                <Button variant="tonal" size="sm" icon={PlayCircle} onClick={() => navigate(`/learning/recording/${s.id}`)}>
                                  {t(s.recording?.watched ? 'progress.attendance.watchAgain' : 'progress.attendance.watchRecording')}
                                </Button>
                                {s.recording?.watched ? (
                                  <span className="flex items-center gap-1 text-caption font-semibold text-success-ink">
                                    <CheckCircle2 size={14} aria-hidden />
                                    {t('progress.attendance.recordingWatched')}
                                  </span>
                                ) : (
                                  <span className="tnum text-caption text-ink3">{fmt.duration(s.recording?.durationSec ?? 0)}</span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </ListGroup>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}
