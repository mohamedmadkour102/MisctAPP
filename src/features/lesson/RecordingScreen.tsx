import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, VideoOff } from 'lucide-react';
import { Avatar, Badge, EmptyState, KeyValue, ListGroup, NavBar, ProgressBar, Screen, SectionHeader, StateSwitch, ToolBadge, cn, toast, useScreenState } from '@/components';
import { useDir, useFmt, useL, useT } from '@/i18n';
import { hash } from '@/lib/ids';
import { setRecordingPosition } from '@/state/actions';
import { useDb } from '@/state/db';
import { useSettings } from '@/state/settings';
import type { LiveSession } from '@/data/types';
import { PlayerSkeleton } from './Chrome';
import { resumePoint, usePositionSaver } from './logic';
import { MediaStage, type StageMeta } from './Stage';
import { buildDeck, slideIndexAt } from './slides';
import { useSimMedia } from './useSimMedia';

export function RecordingScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { sessionId = '' } = useParams();
  const session = useDb((s) => s.sessions[sessionId]);

  if (!session?.recording) {
    const back = session ? `/learning/live/${session.id}` : '/learning/live';
    return (
      <Screen bar={<NavBar title={t('lesson.recording.title')} fallback={back} />}>
        <EmptyState
          icon={VideoOff}
          title={t('lesson.recording.emptyTitle')}
          body={t(session ? 'lesson.recording.emptyBody' : 'lesson.recording.missingBody')}
          actionLabel={t(session ? 'lesson.recording.backToSession' : 'lesson.recording.backToLive')}
          onAction={() => navigate(back, { replace: true })}
        />
      </Screen>
    );
  }
  return <RecordingPlayer key={session.id} session={session} />;
}

function RecordingPlayer({ session }: { session: LiveSession }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const dir = useDir();
  const screen = useScreenState('lesson.recording');
  const ready = screen.state === 'ready';
  const course = useDb((s) => s.courses[session.courseId]);
  const teacher = useDb((s) => s.teachers[session.teacherId]);
  const captions = useSettings((s) => s.captions);
  const playbackRate = useSettings((s) => s.playbackRate);
  const setSettings = useSettings((s) => s.set);
  const [immersive, setImmersive] = useState(false);

  const recording = session.recording ?? { durationSec: session.durationMin * 60, positionSec: 0, watched: false };
  const duration = recording.durationSec;
  const [resumeAt] = useState(() => resumePoint(recording.positionSec, duration, recording.positionSec >= duration * 0.95));

  const endedRef = useRef<() => void>(() => undefined);
  const media = useSimMedia(duration, { initialTime: resumeAt, initialRate: playbackRate, onEnded: () => endedRef.current() });
  const { play, pause, seek, setRate } = media;
  const { onSeekCommit } = usePositionSaver(media, (sec) => setRecordingPosition(session.id, sec));
  endedRef.current = () => {
    setImmersive(false);
    toast(t('lesson.recording.finished'), { tone: 'success' });
  };

  useEffect(() => setRate(playbackRate), [playbackRate, setRate]);
  const started = useRef(false);
  useEffect(() => {
    if (!ready) {
      pause();
      return;
    }
    if (started.current) return;
    started.current = true;
    if (resumeAt > 5) toast(t('lesson.player.resumed', { time: fmt.clock(resumeAt) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const title = L(session.title);
  const teacherName = teacher ? L(teacher.name) : '';
  const deck = useMemo(
    () => buildDeck({ duration, intro: L(session.description), points: session.agenda.map((a) => L(a)), recap: t('lesson.recording.recapNarration') }),
    [duration, session.description, session.agenda, L, t],
  );
  const meta = useMemo<StageMeta>(
    () => ({
      dir,
      subject: course?.subject ?? 'general',
      kicker: t('lesson.recording.kicker'),
      title,
      subtitle: [teacherName, fmt.day(session.startsAt)].filter(Boolean).join(' · '),
      narrator: course ? L(course.title) : '',
      pointLabel: (n, total) => t('lesson.recording.agendaItem', { n, total }),
      recapKicker: t('lesson.recording.wrapUp'),
      recapTitle: t('lesson.recording.covered'),
      seed: hash(session.id),
    }),
    [dir, course, t, L, title, teacherName, fmt, session.startsAt, session.id],
  );

  const jumpTo = useCallback(
    (sec: number) => {
      seek(sec);
      onSeekCommit();
      play();
    },
    [seek, onSeekCommit, play],
  );
  const onRate = useCallback(
    (r: number) => {
      setRate(r);
      setSettings({ playbackRate: r });
    },
    [setRate, setSettings],
  );
  const toggleCaptions = useCallback(() => setSettings({ captions: !useSettings.getState().captions }), [setSettings]);

  const active = slideIndexAt(deck, media.currentTime);
  const percent = recording.watched ? 100 : Math.round((Math.min(duration, recording.positionSec) / duration) * 100);
  const chapters = deck.slides.filter((s) => s.kind === 'point');

  return (
    <Screen
      padded={false}
      bodyClassName={immersive ? 'hidden' : undefined}
      bar={
        <>
          {immersive ? <div className="shrink-0 bg-scrim pt-safe" /> : <NavBar title={t('lesson.recording.title')} subtitle={course ? L(course.title) : undefined} fallback={`/learning/live/${session.id}`} />}
          {ready && (
            <MediaStage
              media={media}
              deck={deck}
              meta={meta}
              title={title}
              captions={captions}
              onToggleCaptions={toggleCaptions}
              onRate={onRate}
              immersive={immersive}
              onImmersive={setImmersive}
              onSeekCommit={onSeekCommit}
            />
          )}
          {immersive && <div className="shrink-0 bg-scrim pb-safe" />}
        </>
      }
    >
      <StateSwitch {...screen} skeleton={<PlayerSkeleton />}>
        <div className="space-y-6 px-4 pb-8 pt-4">
          <section>
            <div className="flex flex-wrap items-center gap-2">
              {recording.watched ? (
                <Badge tone="success" icon={Check}>
                  {t('lesson.recording.watched')}
                </Badge>
              ) : (
                <Badge tone={percent > 0 ? 'info' : 'neutral'}>{percent > 0 ? t('lesson.recording.watchedPercent', { n: percent }) : t('lesson.recording.notWatched')}</Badge>
              )}
              <ToolBadge tool={session.tool} />
            </div>
            <h2 className="auto-dir mt-2 text-title font-bold text-ink">{title}</h2>
            <p className="auto-dir mt-1.5 text-body text-ink2">{L(session.description)}</p>
            {!recording.watched && percent > 0 && <ProgressBar className="mt-3" value={percent} label={t('lesson.recording.watchedPercent', { n: percent })} />}
          </section>

          <ListGroup>
            {teacher && (
              <div className="flex items-center gap-3 px-4 py-3">
                <Avatar name={teacherName} tone={teacher.tone} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-semibold text-ink">{teacherName}</p>
                  <p className="truncate text-caption text-ink3">{L(teacher.title)}</p>
                </div>
              </div>
            )}
            <KeyValue label={t('lesson.recording.date')} value={fmt.when(session.startsAt)} />
            <KeyValue label={t('lesson.recording.duration')} value={<span className="tnum">{fmt.duration(duration)}</span>} />
            {session.attendance && <KeyValue label={t('lesson.recording.attendance')} value={t(`common.status.attendance.${session.attendance.status}`)} />}
          </ListGroup>

          {chapters.length > 0 && (
            <section className="space-y-3">
              <SectionHeader title={t('lesson.recording.agenda')} count={chapters.length} />
              <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {chapters.map((s) => {
                  const on = s.index === active;
                  return (
                    <li key={s.index}>
                      <button
                        type="button"
                        aria-current={on ? 'true' : undefined}
                        onClick={() => jumpTo(s.start)}
                        className={cn('flex min-h-[52px] w-full items-center gap-3 border-s-[3px] px-3.5 py-2.5 text-start', on ? 'border-cyan bg-tint-blue' : 'press border-transparent active:bg-sunken')}
                      >
                        <span className={cn('tnum w-12 shrink-0 text-caption font-semibold', on ? 'text-cyan-ink' : 'text-ink3')}>
                          {fmt.clock(s.start)}
                        </span>
                        <span className={cn('auto-dir min-w-0 flex-1 text-body', on ? 'font-semibold text-ink' : 'text-ink2')}>{s.text}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </StateSwitch>
    </Screen>
  );
}
