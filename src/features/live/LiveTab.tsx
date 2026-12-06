import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, CalendarDays, Hourglass, Play, RotateCcw, Video, VideoOff } from 'lucide-react';
import { Button, Chip, ChipRow, EmptyState, ListGroup, ListRow, SectionHeader, SessionCard, SkeletonCards, StatRing, StateSwitch, toast, useScreenState } from '@/components';
import { useFmt, useT } from '@/i18n';
import type { LiveSession } from '@/data/types';
import { useDb } from '@/state/db';
import { useAttendanceSummary, useSessions } from '@/state/selectors';
import { AttendanceBadge, detailsPath, isJoined, recordingPath, roomPath } from './shared';
import { setLiveFilter, toggleReminder, useLive, type LiveFilter } from './store';

const filters: LiveFilter[] = ['upcoming', 'recorded', 'missed'];

/** Learning → Live. Rendered inside the hub's padded scroll area. */
export function LiveTab() {
  const t = useT();
  const fmt = useFmt();
  const navigate = useNavigate();
  const sessions = useSessions();
  const courses = useDb((s) => s.courses);
  const teachers = useDb((s) => s.teachers);
  const attendance = useAttendanceSummary();
  const reminders = useLive((s) => s.reminders);
  const filter = useLive((s) => s.filter);
  const screen = useScreenState('live.tab');

  const { live, groups } = useMemo(() => {
    const newestFirst = (list: LiveSession[]) => [...list].reverse();
    return {
      live: sessions.filter((s) => s.status === 'live'),
      groups: {
        upcoming: sessions.filter((s) => s.status === 'upcoming'),
        recorded: newestFirst(sessions.filter((s) => s.status === 'ended')),
        missed: newestFirst(sessions.filter((s) => s.status === 'missed')),
      } satisfies Record<LiveFilter, LiveSession[]>,
    };
  }, [sessions]);

  const card = (s: LiveSession, action: ReactNode) => (
    <SessionCard key={s.id} session={s} course={courses[s.courseId]} teacher={teachers[s.teacherId]} onOpen={() => navigate(detailsPath(s.id))} action={action} />
  );

  const remind = (s: LiveSession) => {
    const on = toggleReminder(s.id);
    toast(t(on ? 'live.reminder.set' : 'live.reminder.removed'), { tone: on ? 'success' : 'default' });
  };

  const pastAction = (s: LiveSession) => (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      {s.attendance && (
        <span className="flex items-center gap-2">
          <AttendanceBadge status={s.attendance.status} />
          {s.attendance.minutes > 0 && <span className="tnum text-caption text-ink3">{t('common.minutesShort', { n: s.attendance.minutes })}</span>}
        </span>
      )}
      {s.recording ? (
        <Button variant="tonal" size="sm" icon={s.recording.watched ? RotateCcw : Play} onClick={() => navigate(recordingPath(s.id))}>
          {s.recording.watched ? t('live.recording.watchAgain') : s.recording.positionSec > 0 ? t('live.recording.resumeAt', { time: fmt.clock(s.recording.positionSec) }) : t('live.recording.watch')}
        </Button>
      ) : (
        <span className="flex items-center gap-1.5 text-caption text-ink3">
          <Hourglass size={14} aria-hidden />
          {t('live.recording.preparing')}
        </span>
      )}
    </div>
  );

  const emptyFor: Record<LiveFilter, ReactNode> = {
    upcoming: <EmptyState icon={CalendarDays} title={t('live.tab.empty.upcomingTitle')} body={t('live.tab.empty.upcomingBody')} actionLabel={t('live.tab.empty.upcomingAction')} onAction={() => navigate('/calendar')} />,
    recorded: <EmptyState icon={Play} title={t('live.tab.empty.recordedTitle')} body={t('live.tab.empty.recordedBody')} />,
    missed: <EmptyState icon={VideoOff} title={t('live.tab.empty.missedTitle')} body={t('live.tab.empty.missedBody')} />,
  };

  const list = groups[filter];

  return (
    <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
      {sessions.length === 0 ? (
        <EmptyState icon={Video} title={t('live.tab.empty.allTitle')} body={t('live.tab.empty.allBody')} actionLabel={t('live.tab.empty.allAction')} onAction={() => navigate('/learning/courses')} />
      ) : (
        <>
          {live.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('live.tab.liveNow')} count={live.length} />
              {live.map((s) =>
                card(
                  s,
                  isJoined(s) ? (
                    <Button block icon={Video} onClick={() => navigate(roomPath(s.id))}>
                      {t('live.action.returnToClass')}
                    </Button>
                  ) : (
                    <Button block icon={Video} onClick={() => navigate(detailsPath(s.id), { state: { join: true } })}>
                      {t('live.action.join')}
                    </Button>
                  ),
                ),
              )}
            </section>
          )}

          {attendance.total > 0 && (
            <ListGroup>
              <ListRow
                leading={<StatRing value={attendance.rate} size={44} tone={attendance.rate >= 75 ? 'success' : 'orange'} label={`${t('live.tab.attendance.title')}: ${fmt.pct(attendance.rate)}`} />}
                title={t('live.tab.attendance.title')}
                subtitle={t('live.tab.attendance.detail', { present: attendance.present, partial: attendance.partial, absent: attendance.absent })}
                chevron
                onClick={() => navigate('/progress/attendance')}
              />
            </ListGroup>
          )}

          <section className="space-y-3">
            <SectionHeader title={t('live.tab.sessions')} />
            <ChipRow>
              {filters.map((f) => (
                <Chip key={f} selected={filter === f} count={groups[f].length} onClick={() => setLiveFilter(f)}>
                  {t(`live.tab.filter.${f}`)}
                </Chip>
              ))}
            </ChipRow>
            {list.length === 0
              ? emptyFor[filter]
              : list.map((s) =>
                  card(
                    s,
                    s.status === 'upcoming' ? (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="min-w-0 flex-1" onClick={() => navigate(detailsPath(s.id))}>
                          {t('common.details')}
                        </Button>
                        <Button variant={reminders[s.id] ? 'tonal' : 'outline'} size="sm" className="min-w-0 flex-1" icon={reminders[s.id] ? BellRing : Bell} aria-pressed={!!reminders[s.id]} onClick={() => remind(s)}>
                          {t(reminders[s.id] ? 'live.reminder.on' : 'live.reminder.remind')}
                        </Button>
                      </div>
                    ) : (
                      pastAction(s)
                    ),
                  ),
                )}
          </section>
        </>
      )}
    </StateSwitch>
  );
}
