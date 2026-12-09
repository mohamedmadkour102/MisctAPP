import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CalendarPlus, Play, Video } from 'lucide-react';
import { AssessmentStatusBadge, AssignmentStatusBadge, Badge, BottomSheet, Button, IconTile, KeyValue, ListGroup, SessionStatusBadge, toast } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { CalendarItem } from '@/data/types';
import { isSameDay } from '@/lib/time';
import { useDb } from '@/state/db';
import { derive, useAssessmentState } from '@/state/selectors';
import { recordingPath } from '@/features/live/shared';
import { kindMeta, noon } from './kinds';
import { togglePhoneCalendar, useCalendarPrefs } from './store';

/** C2 — event details. Opens over the calendar; actions depend on what the event is. */
export function EventSheet({ item, onClose }: { item: CalendarItem | null; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const src = item?.source;
  const session = useDb((s) => (src?.type === 'session' ? s.sessions[src.id] : undefined));
  const assignment = useDb((s) => (src?.type === 'assignment' ? s.assignments[src.id] : undefined));
  const event = useDb((s) => (src?.type === 'school' ? s.events.find((e) => e.id === src.id) : undefined));
  const course = useDb((s) => (item?.courseId ? s.courses[item.courseId] : undefined));
  const teacher = useDb((s) => (session ? s.teachers[session.teacherId] : undefined));
  const assessmentState = useAssessmentState(src?.type === 'assessment' ? src.id : '');
  const added = useCalendarPrefs((s) => !!item && !!s.added[item.id]);

  if (!item || !src) return null;

  const meta = kindMeta[item.kind];
  const start = new Date(item.startsAt);
  const end = new Date(item.endsAt);
  const oneDay = isSameDay(start, end);
  const date = item.allDay ? (oneDay ? fmt.dateLong(noon(start)) : `${fmt.day(noon(start))} – ${fmt.day(noon(end))}`) : fmt.dateLong(start);
  const instant = item.startsAt === item.endsAt;
  const time = item.allDay ? t('calendar.agenda.allDay') : instant ? fmt.time(start) : `${fmt.time(start)} – ${oneDay ? fmt.time(end) : fmt.when(end)}`;
  const description = event ? L(event.description) : session ? L(session.description) : assignment ? L(assignment.description) : '';

  const go = (to: string, state?: unknown) => {
    onClose();
    navigate(to, state ? { state } : undefined);
  };
  const togglePhone = () => {
    const on = togglePhoneCalendar(item.id);
    toast(t(on ? 'calendar.phone.addedToast' : 'calendar.phone.removedToast'), { tone: on ? 'success' : 'default' });
  };

  const watchable = item.kind === 'missed' && !!session?.recording;

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t(`calendar.kind.${item.kind}`)}
      subtitle={fmt.when(item.allDay ? noon(start) : start, !item.allDay)}
      footer={
        <div className="space-y-2.5">
          {item.canJoin && item.link && (
            <Button block icon={Video} onClick={() => go(item.link!, { join: true })}>
              {t('calendar.sheet.join')}
            </Button>
          )}
          {watchable && (
            <Button block icon={Play} onClick={() => go(recordingPath(src.id))}>
              {t('live.recording.watch')}
            </Button>
          )}
          {item.link && (
            <Button block variant={item.canJoin || watchable ? 'outline' : 'primary'} iconEnd={ArrowRight} flipIcon onClick={() => go(item.link!)}>
              {t(`calendar.sheet.open.${src.type}`)}
            </Button>
          )}
          <Button block variant={added ? 'tonal' : 'outline'} icon={added ? CalendarCheck : CalendarPlus} aria-pressed={added} onClick={togglePhone}>
            {t(added ? 'calendar.phone.added' : 'calendar.phone.add')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <IconTile icon={meta.icon} tone={meta.tile} size={44} />
          <div className="min-w-0 flex-1">
            <h3 className="auto-dir text-heading font-bold text-ink">{L(item.title)}</h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 empty:hidden">
              {session && <SessionStatusBadge status={session.status} />}
              {assignment && <AssignmentStatusBadge status={derive.assignmentStatus(assignment)} />}
              {assessmentState && <AssessmentStatusBadge status={assessmentState.status} />}
              {added && (
                <Badge tone="success" icon={CalendarCheck}>
                  {t('calendar.phone.badge')}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <ListGroup>
          <KeyValue label={t('common.date')} value={date} />
          <KeyValue label={t(instant && src.type !== 'school' && src.type !== 'lifestyle' ? 'calendar.sheet.due' : 'calendar.sheet.time')} value={<span className="tnum">{time}</span>} />
          {course && <KeyValue label={t('common.course')} value={L(course.title)} />}
          {src.type === 'lifestyle' && item.subtitle && <KeyValue label={t('calendar.sheet.details')} value={L(item.subtitle)} />}
          {teacher && <KeyValue label={t('common.teacher')} value={L(teacher.name)} />}
          {event?.location && <KeyValue label={t('calendar.sheet.location')} value={L(event.location)} />}
        </ListGroup>

        {description && (
          <div className="space-y-1.5">
            <p className="overline">{t('calendar.sheet.about')}</p>
            <p className="auto-dir text-body text-ink2">{description}</p>
          </div>
        )}

        {src.type === 'school' && <p className="text-caption text-ink3">{t('calendar.sheet.schoolNote')}</p>}
      </div>
    </BottomSheet>
  );
}
