import { useNavigate } from 'react-router-dom';
import { CheckCircle2, DoorOpen, Info, Play, X } from 'lucide-react';
import { Button, KeyValue, ListGroup, NavBar, Notice, Screen, StickyFooter, cn } from '@/components';
import { useL, useT } from '@/i18n';
import { XP } from '@/data/rules';
import type { LiveSession } from '@/data/types';
import { AttendanceBadge, detailsPath } from '../shared';
import type { RoomData } from '../store';

/** What the learner sees after leaving the room or after the teacher closes the class. */
export function RoomSummary({ session, room }: { session: LiveSession; room: RoomData }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const ended = !!room.finished?.ended;
  const att = session.attendance;
  const Icon = ended ? CheckCircle2 : DoorOpen;
  const toDetails = () => navigate(detailsPath(session.id), { replace: true });

  return (
    <Screen
      bar={<NavBar tone="navy" title={t('live.summary.title')} close={X} onBack={toDetails} />}
      footer={
        <StickyFooter>
          <div className="flex gap-2.5">
            <Button variant="outline" className="min-w-0 flex-1" onClick={toDetails}>
              {t('live.summary.toDetails')}
            </Button>
            <Button className="min-w-0 flex-1" onClick={() => navigate('/learning/live', { replace: true })}>
              {t('live.summary.toLive')}
            </Button>
          </div>
        </StickyFooter>
      }
    >
      <section className="flex flex-col items-center pt-4 text-center animate-pop-in">
        <span className={cn('grid h-16 w-16 place-items-center rounded-full', ended ? 'bg-tint-green text-success-ink' : 'bg-tint-amber text-warning-ink')}>
          <Icon size={30} strokeWidth={1.75} aria-hidden />
        </span>
        <h2 className="mt-4 text-title font-bold text-ink">{t(ended ? 'live.summary.endedTitle' : 'live.summary.leftTitle')}</h2>
        <p className="auto-dir mt-1 text-body text-ink2">{L(session.title)}</p>
        <p className="mt-1 max-w-[300px] text-caption text-ink3">{t(ended ? 'live.summary.endedBody' : 'live.summary.leftBody')}</p>
      </section>

      <ListGroup>
        {att && <KeyValue label={t('live.summary.attendance')} value={<AttendanceBadge status={att.status} />} />}
        {att && <KeyValue label={t('live.summary.timeInClass')} value={<span className="tnum">{t('common.minutesShort', { n: att.minutes })}</span>} />}
        {ended && <KeyValue label={t('live.summary.xp')} value={<span className="tnum text-orange-ink">{t('common.xpGain', { n: XP.session })}</span>} />}
        <KeyValue label={t('live.summary.messages')} value={<span className="tnum">{room.sent.length}</span>} />
        <KeyValue label={t('live.summary.polls')} value={<span className="tnum">{Object.keys(room.votes).length}</span>} />
      </ListGroup>

      <Notice tone="info" icon={ended ? Play : Info}>
        {t(ended ? 'live.summary.recordingReady' : 'live.summary.recordingLater')}
      </Notice>
    </Screen>
  );
}
