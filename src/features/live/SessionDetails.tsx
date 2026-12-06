import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bell, BellRing, BookOpen, CalendarCheck, CalendarDays, CalendarPlus, Clock, Hourglass, Info, Mic, MicOff, Play, UserCheck, UserX, Users, Video, VideoOff } from 'lucide-react';
import {
  Avatar,
  BottomSheet,
  Button,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SessionStatusBadge,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  Switch,
  ToolBadge,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { isSameDay } from '@/lib/time';
import { joinSession } from '@/state/actions';
import { useDb } from '@/state/db';
import { sessionCalendarId, togglePhoneCalendar, useCalendarPrefs } from '@/features/calendar/store';
import { AttendanceBadge, isJoined, recordingPath, roomPath, toolName } from './shared';
import { enterRoom, toggleReminder, useLive } from './store';

const attendanceIcon = { present: UserCheck, partial: Clock, absent: UserX } as const;
const attendanceTone = { present: 'green', partial: 'amber', absent: 'red' } as const;

export function SessionDetails() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId = '' } = useParams();
  const session = useDb((s) => s.sessions[sessionId]);
  const course = useDb((s) => (session ? s.courses[session.courseId] : undefined));
  const teacher = useDb((s) => (session ? s.teachers[session.teacherId] : undefined));
  const reminderOn = useLive((s) => !!s.reminders[sessionId]);
  const inCalendar = useCalendarPrefs((s) => !!s.added[sessionCalendarId(sessionId)]);
  const screen = useScreenState('live.details');
  const [prejoin, setPrejoin] = useState(false);
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);

  const joined = isJoined(session);
  const canJoin = session?.status === 'live' && !joined;

  // "Join" on a card elsewhere lands here with the pre-join sheet already open.
  const wantsJoin = !!(location.state as { join?: boolean } | null)?.join;
  useEffect(() => {
    if (!wantsJoin) return;
    if (canJoin) setPrejoin(true);
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsJoin]);

  const join = useAction(() => {
    if (!session) return;
    joinSession(session.id);
    enterRoom(session.id, new Date(session.startsAt).getTime(), { mic, cam });
    setPrejoin(false);
    navigate(roomPath(session.id));
  });

  if (!session) {
    return (
      <Screen bar={<NavBar title={t('live.details.title')} fallback="/learning/live" />}>
        <EmptyState icon={VideoOff} title={t('live.details.notFoundTitle')} body={t('live.details.notFoundBody')} actionLabel={t('live.details.notFoundAction')} onAction={() => navigate('/learning/live', { replace: true })} />
      </Screen>
    );
  }

  const tool = toolName[session.tool];
  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMin * 60_000);
  const over = session.status === 'ended' || session.status === 'missed';
  const att = session.attendance;
  const leftEarly = session.status === 'live' && !joined && !!att && att.minutes > 0;

  const remind = () => {
    const on = toggleReminder(session.id);
    toast(t(on ? 'live.reminder.set' : 'live.reminder.removed'), { tone: on ? 'success' : 'default' });
  };
  const addToCalendar = () => {
    const on = togglePhoneCalendar(sessionCalendarId(session.id));
    toast(t(on ? 'calendar.phone.addedToast' : 'calendar.phone.removedToast'), { tone: on ? 'success' : 'default' });
  };

  let footer: ReactNode;
  if (session.status === 'live') {
    footer = (
      <StickyFooter>
        {joined ? (
          <Button block icon={Video} onClick={() => navigate(roomPath(session.id))}>
            {t('live.action.returnToClass')}
          </Button>
        ) : (
          <Button block icon={Video} onClick={() => setPrejoin(true)}>
            {t(leftEarly ? 'live.action.rejoinSession' : 'live.action.joinSession')}
          </Button>
        )}
      </StickyFooter>
    );
  } else if (session.status === 'upcoming') {
    footer = (
      <StickyFooter>
        <div className="flex gap-2">
          <Button variant={inCalendar ? 'tonal' : 'outline'} size="sm" className="min-w-0 flex-1" icon={inCalendar ? CalendarCheck : CalendarPlus} aria-pressed={inCalendar} onClick={addToCalendar}>
            {t(inCalendar ? 'live.details.inCalendar' : 'live.details.addToCalendar')}
          </Button>
          <Button variant={reminderOn ? 'tonal' : 'outline'} size="sm" className="min-w-0 flex-1" icon={reminderOn ? BellRing : Bell} aria-pressed={reminderOn} onClick={remind}>
            {t(reminderOn ? 'live.reminder.on' : 'live.reminder.remind')}
          </Button>
        </div>
        <Button block disabled icon={Video} className="mt-2.5">
          {isSameDay(start, new Date()) ? t('live.details.joinOpensAt', { time: fmt.time(start) }) : t('live.details.joinOpensOn', { when: fmt.when(start) })}
        </Button>
      </StickyFooter>
    );
  } else if (session.recording) {
    footer = (
      <StickyFooter>
        <Button block icon={Play} onClick={() => navigate(recordingPath(session.id))}>
          {session.recording.positionSec > 0 && !session.recording.watched ? t('live.recording.resumeAt', { time: fmt.clock(session.recording.positionSec) }) : t('live.recording.watch')}
        </Button>
      </StickyFooter>
    );
  } else {
    footer = (
      <StickyFooter>
        <p className="flex items-start gap-2 text-caption text-ink3">
          <Hourglass size={16} className="mt-0.5" aria-hidden />
          {t('live.details.noRecording')}
        </p>
      </StickyFooter>
    );
  }

  return (
    <Screen bar={<NavBar title={t('live.details.title')} fallback="/learning/live" />} footer={footer}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <SessionStatusBadge status={session.status} />
            <ToolBadge tool={session.tool} />
            {session.status === 'live' && <span className="text-caption font-medium text-success-ink">{t('common.startedAgo', { when: fmt.rel(session.startsAt) })}</span>}
          </div>
          <h2 className="auto-dir text-title font-bold text-ink">{L(session.title)}</h2>
          {teacher && (
            <div className="flex items-center gap-3">
              <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />
              <div className="min-w-0">
                <p className="truncate text-body font-semibold text-ink">{L(teacher.name)}</p>
                <p className="truncate text-caption text-ink3">{L(teacher.title)}</p>
              </div>
            </div>
          )}
        </section>

        {joined && (
          <Notice tone="success" icon={UserCheck} title={t('live.details.inClassTitle')}>
            {t('live.details.inClassBody', { time: fmt.time(att?.joinedAt ?? start) })}
          </Notice>
        )}

        {(over || leftEarly) && att && (
          <section className="space-y-3">
            <SectionHeader title={t('live.details.attendance')} />
            <ListGroup>
              <div className="flex items-center gap-3 px-4 py-3">
                <IconTile icon={attendanceIcon[att.status]} tone={attendanceTone[att.status]} />
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink">{t(leftEarly ? 'live.details.attendanceText.leftEarly' : `live.details.attendanceText.${att.status}`)}</p>
                  <p className="tnum mt-0.5 text-caption text-ink3">{t('live.details.attendanceMinutes', { n: att.minutes, total: session.durationMin })}</p>
                </div>
                <AttendanceBadge status={att.status} />
              </div>
            </ListGroup>
          </section>
        )}

        <ListGroup>
          <ListRow
            leading={<IconTile icon={CalendarDays} tone="cyan" />}
            title={fmt.dateLong(start)}
            subtitle={
              <span className="tnum">
                {fmt.time(start)} – {fmt.time(end)} · {t('common.minutesShort', { n: session.durationMin })}
              </span>
            }
          />
          <ListRow leading={<IconTile icon={Users} tone="slate" />} title={t(`live.details.participants.${session.status}`, { n: session.participantsCount })} subtitle={t('live.details.participantsLabel')} />
          {course && <ListRow leading={<IconTile icon={BookOpen} tone="orange" />} title={L(course.title)} subtitle={t('common.course')} chevron onClick={() => navigate(`/learning/course/${course.id}`)} />}
        </ListGroup>

        <section className="space-y-2">
          <SectionHeader title={t('live.details.about')} />
          <p className="auto-dir text-body text-ink2">{L(session.description)}</p>
        </section>

        {session.agenda.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('live.details.agenda')} count={session.agenda.length} />
            <ListGroup>
              {session.agenda.map((item, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <span className="tnum mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-tint-slate text-micro font-bold text-ink2">{i + 1}</span>
                  <span className="auto-dir min-w-0 flex-1 text-body text-ink">{L(item)}</span>
                </div>
              ))}
            </ListGroup>
          </section>
        )}

        {session.recording && (
          <section className="space-y-3">
            <SectionHeader title={t('live.details.recording')} />
            <ListGroup>
              <ListRow
                leading={<IconTile icon={Play} tone="cyan" />}
                title={t('live.details.recordingRow')}
                subtitle={
                  <span className="tnum">
                    {fmt.duration(session.recording.durationSec)} ·{' '}
                    {session.recording.watched
                      ? t('live.recording.watched')
                      : session.recording.positionSec > 0
                        ? t('live.recording.resumeAt', { time: fmt.clock(session.recording.positionSec) })
                        : t('live.recording.notWatched')}
                  </span>
                }
                chevron
                onClick={() => navigate(recordingPath(session.id))}
              />
            </ListGroup>
          </section>
        )}
      </StateSwitch>

      <BottomSheet
        open={prejoin}
        onClose={() => setPrejoin(false)}
        title={t('live.prejoin.title')}
        subtitle={L(session.title)}
        footer={
          <Button block icon={Video} loading={join.pending} onClick={() => join.run()}>
            {t('live.prejoin.confirm')}
          </Button>
        }
      >
        <div className="space-y-4">
          <ListGroup>
            <ListRow
              leading={<IconTile icon={mic ? Mic : MicOff} tone={mic ? 'cyan' : 'slate'} />}
              title={t('live.prejoin.mic')}
              subtitle={t(mic ? 'live.prejoin.on' : 'live.prejoin.off')}
              trailing={<Switch checked={mic} onChange={setMic} label={t('live.prejoin.mic')} />}
            />
            <ListRow
              leading={<IconTile icon={cam ? Video : VideoOff} tone={cam ? 'cyan' : 'slate'} />}
              title={t('live.prejoin.cam')}
              subtitle={t(cam ? 'live.prejoin.on' : 'live.prejoin.off')}
              trailing={<Switch checked={cam} onChange={setCam} label={t('live.prejoin.cam')} />}
            />
          </ListGroup>
          <Notice tone="info" icon={Info} title={t('live.prejoin.noteTitle', { tool })}>
            {t('live.prejoin.noteBody', { tool })}
          </Notice>
        </div>
      </BottomSheet>
    </Screen>
  );
}
