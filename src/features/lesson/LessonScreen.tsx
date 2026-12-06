import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardCheck, Languages, Lock, RotateCcw, SearchX } from 'lucide-react';
import { BottomSheet, Button, EmptyState, IconButton, IconTile, ListGroup, ListRow, NavBar, Screen, Spinner, StateSwitch, toast, useAction, useScreenState, type TabItem } from '@/components';
import { pickL, translate, useFmt, useL, useT } from '@/i18n';
import { hash } from '@/lib/ids';
import { completeLesson, removeDownload, setLessonPosition, toggleBookmark } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { derive } from '@/state/selectors';
import { useSettings } from '@/state/settings';
import type { Assessment, ID, Lesson } from '@/data/types';
import { CIRCUIT_GOALS, CircuitLab } from './CircuitLab';
import { CompletionSheet, LessonHeader, NarrationSheet, PlayerSkeleton, type CompletionData } from './Chrome';
import { EMPTY_LAB, useLab } from './labStore';
import { gateFor, nextStepOf, resumePoint, sizeLabel, useDownloadSim, usePositionSaver } from './logic';
import { KeyPointsPanel, NotesPanel, OutlinePanel, TabHost, TranscriptPanel, YaraPanel } from './Panels';
import { MediaStage, type StageMeta } from './Stage';
import { buildDeck, slideIndexAt } from './slides';
import { useSimMedia } from './useSimMedia';

/* ───────────── Route ───────────── */

export function LessonScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { lessonId = '' } = useParams();
  const lesson = useDb((s) => s.lessons[lessonId]);
  const locked = useDb((s) => (s.lessons[lessonId] ? derive.isLessonLocked(s, s.lessons[lessonId]) : false));

  if (!lesson) {
    return (
      <Screen bar={<NavBar title={t('lesson.player.title')} fallback="/learning/courses" />}>
        <EmptyState icon={SearchX} title={t('lesson.missing.title')} body={t('lesson.missing.body')} actionLabel={t('lesson.missing.action')} onAction={() => navigate('/learning/courses', { replace: true })} />
      </Screen>
    );
  }
  if (locked) return <LockedLesson lesson={lesson} />;
  if (lesson.kind === 'interactive' && lesson.interactiveKey === 'circuit') return <InteractiveLesson key={lesson.id} lesson={lesson} />;
  return <VideoLesson key={lesson.id} lesson={lesson} />;
}

/* ───────────── Locked ───────────── */

function LockedLesson({ lesson }: { lesson: Lesson }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const db = useDb();
  const course = db.courses[lesson.courseId];
  const enrolled = course?.enrollment === 'enrolled';
  const gate = enrolled ? gateFor(db, lesson) : undefined;
  const chapter = course?.chapters.find((c) => c.id === lesson.chapterId);
  const coursePath = course ? (enrolled ? `/learning/course/${course.id}` : `/learning/explore/${course.id}`) : '/learning/courses';

  return (
    <Screen bar={<NavBar title={course ? L(course.title) : t('lesson.player.title')} fallback={coursePath} />}>
      <div className="mx-auto flex max-w-[340px] flex-col items-center pt-10 text-center animate-fade-in">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-amber text-warning-ink">
          <Lock size={28} strokeWidth={1.75} aria-hidden />
        </span>
        <h2 className="mt-4 text-title font-bold text-ink">{t('lesson.locked.title')}</h2>
        <p className="auto-dir mt-1 text-body font-medium text-ink2">{L(lesson.title)}</p>
        <p className="auto-dir mt-3 text-body text-ink3">
          {!enrolled
            ? t('lesson.locked.notEnrolled', { course: course ? L(course.title) : '' })
            : gate
              ? t('lesson.locked.byQuiz', { quiz: L(gate.title), unit: chapter ? L(chapter.title) : '' })
              : t('lesson.locked.generic')}
        </p>
        <div className="mt-6 w-full space-y-2.5">
          {gate && (
            <Button block icon={ClipboardCheck} onClick={() => navigate(`/learning/assessment/${gate.id}`)}>
              {t('lesson.locked.goQuiz')}
            </Button>
          )}
          <Button block variant={gate ? 'outline' : 'primary'} onClick={() => navigate(coursePath, { replace: true })}>
            {t(enrolled ? 'lesson.locked.backToCourse' : 'lesson.locked.viewCourse')}
          </Button>
        </div>
      </div>
    </Screen>
  );
}

/* ───────────── Shared wiring for both lesson kinds ───────────── */

function useLessonContext(lesson: Lesson) {
  const db = useDb();
  return useMemo(() => {
    const course = db.courses[lesson.courseId];
    const chapterIdx = course.chapters.findIndex((c) => c.id === lesson.chapterId);
    const adj = derive.adjacentLessons(db, lesson.id);
    const nextLocked = !!adj.next && derive.isLessonLocked(db, adj.next);
    return {
      course,
      chapter: course.chapters[chapterIdx],
      chapterNo: chapterIdx + 1,
      prev: adj.prev,
      next: adj.next,
      position: adj.index + 1,
      total: adj.total,
      nextLocked,
      // the quiz standing between the learner and what comes next (after the last lesson: the unit's own quiz)
      gate: adj.next ? (nextLocked ? gateFor(db, adj.next) : undefined) : gateFor(db, lesson, true),
      step: nextStepOf(db, lesson),
      progress: derive.courseProgress(db, lesson.courseId),
      bookmarked: db.bookmarks.some((b) => b.lessonId === lesson.id),
      notesCount: db.notes.filter((n) => n.lessonId === lesson.id).length,
    };
  }, [db, lesson]);
}

function useLessonNav(lesson: Lesson) {
  const navigate = useNavigate();
  const goLesson = useCallback((id: ID, autoplay = false) => navigate(`/learning/lesson/${id}`, { replace: true, state: autoplay ? { autoplay: true } : null }), [navigate]);
  const goQuiz = useCallback((id: ID) => navigate(`/learning/assessment/${id}`), [navigate]);
  const goCourse = useCallback(() => navigate(`/learning/course/${lesson.courseId}`), [navigate, lesson.courseId]);
  return { navigate, goLesson, goQuiz, goCourse };
}

function useBookmarkToggle(lessonId: ID) {
  const t = useT();
  return useCallback(() => {
    const on = toggleBookmark(lessonId);
    toast(t(on ? 'lesson.actions.bookmarkAdded' : 'lesson.actions.bookmarkRemoved'), { tone: on ? 'success' : 'default' });
  }, [lessonId, t]);
}

function useLessonDownload(lesson: Lesson) {
  const t = useT();
  const navigate = useNavigate();
  const download = useDownloadSim(lesson.id, () =>
    toast(t('lesson.download.saved'), { tone: 'success', actionLabel: t('lesson.download.view'), onAction: () => navigate('/account/downloads') }),
  );
  const remove = useCallback(() => {
    removeDownload(lesson.id);
    toast(t('lesson.download.removed', { size: sizeLabel(t, lesson.downloadSizeMb) }));
  }, [lesson.id, lesson.downloadSizeMb, t]);
  return { download, remove };
}

/* ───────────── Video lesson ───────────── */

type VideoTab = 'outline' | 'transcript' | 'notes' | 'yara';

function VideoLesson({ lesson }: { lesson: Lesson }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const location = useLocation();
  const screen = useScreenState('lesson.player');
  const ready = screen.state === 'ready';
  const ctx = useLessonContext(lesson);
  const { navigate, goLesson, goQuiz, goCourse } = useLessonNav(lesson);
  const { course } = ctx;

  const narrationLang = useSettings((s) => s.narrationLang);
  const narrationVoice = useSettings((s) => s.narrationVoice);
  const captions = useSettings((s) => s.captions);
  const playbackRate = useSettings((s) => s.playbackRate);
  const autoplayNext = useSettings((s) => s.autoplayNext);
  const setSettings = useSettings((s) => s.set);

  const [tab, setTab] = useState<VideoTab>('outline');
  const [immersive, setImmersive] = useState(false);
  const [narrationOpen, setNarrationOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [composeTick, setComposeTick] = useState(0);
  const [completion, setCompletion] = useState<CompletionData | null>(null);

  const { download, remove: removeDl } = useLessonDownload(lesson);
  const onBookmark = useBookmarkToggle(lesson.id);

  /* The engine */
  // A note or deep link may ask for a specific moment: /learning/lesson/:id?t=<seconds>
  const [resumeAt] = useState(() => {
    const asked = Number(new URLSearchParams(location.search).get('t') ?? (location.state as { atSec?: number } | null)?.atSec);
    if (Number.isFinite(asked) && asked > 0) return Math.min(asked, Math.max(0, lesson.durationSec - 5));
    return resumePoint(lesson.positionSec, lesson.durationSec, lesson.status === 'completed');
  });
  const finishRef = useRef<(source: CompletionData['source']) => void>(() => undefined);
  const media = useSimMedia(lesson.durationSec, {
    initialTime: resumeAt,
    initialRate: playbackRate,
    fullyBuffered: download.downloaded,
    onEnded: () => finishRef.current('ended'),
  });
  const { play, pause, seek, setRate, getTime } = media;
  const saver = usePositionSaver(media, (sec) => setLessonPosition(lesson.id, sec));

  const finish = (source: CompletionData['source']) => {
    const result = completeLesson(lesson.id);
    setImmersive(false);
    setMoreOpen(false);
    setNarrationOpen(false);
    if (result.courseCompleted) {
      toast(t('lesson.complete.courseDone'), { tone: 'success' });
      navigate(`/learning/course/${lesson.courseId}/complete`);
      return;
    }
    setCompletion({ result, source });
  };
  finishRef.current = finish;
  const markDone = useAction(
    () => {
      pause();
      finish('manual');
    },
    { offlineOk: true, delay: 380 },
  );

  useEffect(() => setRate(playbackRate), [playbackRate, setRate]);

  /* First paint of the stage: resume notice, and auto-start when we arrived by auto-advance. */
  const wantsAutoplay = !!(location.state as { autoplay?: boolean } | null)?.autoplay;
  const started = useRef(false);
  useEffect(() => {
    if (!ready) {
      pause();
      return;
    }
    if (started.current) return;
    started.current = true;
    if (resumeAt > 5) toast(t('lesson.player.resumed', { time: fmt.clock(resumeAt) }));
    if (wantsAutoplay) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /* The film */
  const deck = useMemo(
    () =>
      buildDeck({
        duration: lesson.durationSec,
        intro: pickL(lesson.summary, narrationLang),
        points: lesson.points.map((p) => pickL(p, narrationLang)),
        recap: translate(narrationLang, 'lesson.stage.recapNarration'),
      }),
    [lesson.durationSec, lesson.summary, lesson.points, narrationLang],
  );
  const meta = useMemo<StageMeta>(
    () => ({
      dir: narrationLang === 'ar' ? 'rtl' : 'ltr',
      subject: course.subject,
      kicker: translate(narrationLang, `common.subject.${course.subject}`),
      title: pickL(lesson.title, narrationLang),
      subtitle: [ctx.chapter && pickL(ctx.chapter.title, narrationLang), translate(narrationLang, 'lesson.player.position', { n: ctx.position, total: ctx.total })].filter(Boolean).join(' · '),
      narrator: translate(narrationLang, narrationVoice === 'female' ? 'lesson.stage.narratorFemale' : 'lesson.stage.narratorMale'),
      pointLabel: (n, total) => translate(narrationLang, 'lesson.stage.point', { n, total }),
      recapKicker: translate(narrationLang, 'lesson.stage.recap'),
      recapTitle: translate(narrationLang, 'lesson.stage.recapTitle'),
      seed: hash(lesson.id),
    }),
    [narrationLang, narrationVoice, course.subject, lesson.title, lesson.id, ctx.chapter, ctx.position, ctx.total],
  );

  /* Stable handlers for the memoised panels */
  const { onSeekCommit } = saver;
  const jumpTo = useCallback(
    (sec: number) => {
      seek(sec);
      onSeekCommit();
      play();
    },
    [seek, onSeekCommit, play],
  );
  const openNarration = useCallback(() => setNarrationOpen(true), []);
  const onRate = useCallback(
    (r: number) => {
      setRate(r);
      setSettings({ playbackRate: r });
    },
    [setRate, setSettings],
  );
  const toggleCaptions = useCallback(() => setSettings({ captions: !useSettings.getState().captions }), [setSettings]);
  const composeNote = () => {
    setTab('notes');
    setComposeTick((n) => n + 1);
  };

  const tabs: TabItem<VideoTab>[] = [
    { value: 'outline', label: t('lesson.tabs.outline') },
    { value: 'transcript', label: t('lesson.tabs.transcript') },
    { value: 'notes', label: t('lesson.tabs.notes'), count: ctx.notesCount },
    { value: 'yara', label: t('lesson.tabs.yara') },
  ];
  const completed = lesson.status === 'completed';

  return (
    <Screen
      padded={false}
      bodyClassName={immersive ? 'hidden' : undefined}
      bar={
        <>
          {immersive ? (
            <div className="shrink-0 bg-scrim pt-safe" />
          ) : (
            <NavBar
              title={L(course.title)}
              subtitle={t('lesson.player.position', { n: ctx.position, total: ctx.total })}
              fallback={`/learning/course/${course.id}`}
              actions={<IconButton icon={Languages} label={t('lesson.narration.title')} onClick={openNarration} />}
            />
          )}
          {ready && (
            <MediaStage
              media={media}
              deck={deck}
              meta={meta}
              title={L(lesson.title)}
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
        <LessonHeader
          lesson={lesson}
          course={course}
          chapter={ctx.chapter}
          chapterNo={ctx.chapterNo}
          position={ctx.position}
          total={ctx.total}
          prev={ctx.prev}
          next={ctx.next}
          nextLocked={ctx.nextLocked}
          gate={ctx.gate}
          onGo={(l) => goLesson(l.id)}
          onQuiz={(a: Assessment) => goQuiz(a.id)}
          bookmarked={ctx.bookmarked}
          onBookmark={onBookmark}
          download={download}
          onRemoveDownload={removeDl}
          onNote={composeNote}
          onMore={() => setMoreOpen(true)}
        />
        <TabHost<VideoTab> items={tabs} value={tab} onChange={setTab} fill="yara">
          {(height) =>
            tab === 'outline' ? (
              <OutlinePanel courseId={course.id} currentId={lesson.id} onSelect={goLesson} onQuiz={goQuiz} />
            ) : tab === 'transcript' ? (
              <TranscriptPanel
                deck={deck}
                activeIndex={slideIndexAt(deck, media.currentTime)}
                dir={meta.dir}
                languageName={t(narrationLang === 'ar' ? 'lesson.narration.langAr' : 'lesson.narration.langEn')}
                onSeek={jumpTo}
                onSettings={openNarration}
              />
            ) : tab === 'notes' ? (
              <NotesPanel lessonId={lesson.id} nowSec={Math.floor(media.currentTime)} getTime={getTime} onSeek={jumpTo} onBeforeCompose={pause} composeTick={composeTick} />
            ) : (
              <YaraPanel lessonId={lesson.id} height={height} />
            )
          }
        </TabHost>
      </StateSwitch>

      <NarrationSheet open={narrationOpen} onClose={() => setNarrationOpen(false)} />

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title={t('lesson.more.title')}>
        <ListGroup>
          {completed ? (
            <ListRow leading={<IconTile icon={CheckCircle2} tone="green" />} title={t('common.status.lesson.completed')} subtitle={lesson.completedAt ? t('lesson.more.completedOn', { when: fmt.dateLong(lesson.completedAt) }) : undefined} />
          ) : (
            <ListRow
              leading={<IconTile icon={CheckCircle2} tone="cyan" />}
              title={t('lesson.more.markDone')}
              subtitle={t('lesson.more.markDoneHint', { xp: lesson.xp })}
              trailing={markDone.pending ? <Spinner className="text-ink3" /> : undefined}
              onClick={() => !markDone.pending && markDone.run()}
            />
          )}
          <ListRow
            leading={<IconTile icon={RotateCcw} />}
            title={t('lesson.more.restart')}
            onClick={() => {
              setMoreOpen(false);
              jumpTo(0);
            }}
          />
          <ListRow
            leading={<IconTile icon={Languages} />}
            title={t('lesson.narration.title')}
            chevron
            onClick={() => {
              setMoreOpen(false);
              setNarrationOpen(true);
            }}
          />
          <ListRow leading={<IconTile icon={BookOpen} />} title={t('lesson.more.course')} subtitle={L(course.title)} chevron onClick={goCourse} />
        </ListGroup>
      </BottomSheet>

      <CompletionSheet
        data={completion}
        lesson={lesson}
        course={course}
        progress={ctx.progress}
        step={ctx.step}
        autoplay={autoplayNext}
        onClose={() => setCompletion(null)}
        onStep={(auto) => {
          const step = ctx.step;
          setCompletion(null);
          if (step.kind === 'lesson') goLesson(step.lesson.id, auto || completion?.source === 'ended');
          else if (step.kind === 'quiz') goQuiz(step.assessment.id);
          else goCourse();
        }}
        onReplay={() => {
          setCompletion(null);
          jumpTo(0);
        }}
        onCourse={goCourse}
      />
    </Screen>
  );
}

/* ───────────── Interactive lesson ───────────── */

type LabTab = 'outline' | 'points' | 'notes' | 'yara';

function InteractiveLesson({ lesson }: { lesson: Lesson }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const screen = useScreenState('lesson.interactive');
  const ctx = useLessonContext(lesson);
  const { navigate, goLesson, goQuiz, goCourse } = useLessonNav(lesson);
  const { course } = ctx;
  const autoplayNext = useSettings((s) => s.autoplayNext);
  const lab = useLab((s) => s.labs[lesson.id]) ?? EMPTY_LAB;

  const [tab, setTab] = useState<LabTab>('points');
  const [moreOpen, setMoreOpen] = useState(false);
  const [composeTick, setComposeTick] = useState(0);
  const [completion, setCompletion] = useState<CompletionData | null>(null);
  const { download, remove: removeDl } = useLessonDownload(lesson);
  const onBookmark = useBookmarkToggle(lesson.id);
  const completed = lesson.status === 'completed';

  /* Progress through the activity is the lesson's "position". */
  const goalsDone = lab.explored.length + (lab.closedOnce ? 1 : 0);
  useEffect(() => {
    if (goalsDone > 0 && goalsDone < CIRCUIT_GOALS) setLessonPosition(lesson.id, (lesson.durationSec * goalsDone) / CIRCUIT_GOALS);
  }, [goalsDone, lesson.id, lesson.durationSec]);

  const finish = () => {
    if (getDb().lessons[lesson.id]?.status === 'completed') return;
    const result = completeLesson(lesson.id);
    setMoreOpen(false);
    if (result.courseCompleted) {
      toast(t('lesson.complete.courseDone'), { tone: 'success' });
      navigate(`/learning/course/${lesson.courseId}/complete`);
      return;
    }
    setCompletion({ result, source: 'manual' });
  };
  const markDone = useAction(finish, { offlineOk: true, delay: 380 });

  const tabs: TabItem<LabTab>[] = [
    { value: 'points', label: t('lesson.tabs.points') },
    { value: 'outline', label: t('lesson.tabs.outline') },
    { value: 'notes', label: t('lesson.tabs.notes'), count: ctx.notesCount },
    { value: 'yara', label: t('lesson.tabs.yara') },
  ];

  return (
    <Screen padded={false} bar={<NavBar title={L(course.title)} subtitle={t('lesson.player.position', { n: ctx.position, total: ctx.total })} fallback={`/learning/course/${course.id}`} />}>
      <StateSwitch {...screen} skeleton={<PlayerSkeleton />}>
        <CircuitLab lessonId={lesson.id} completed={completed} onGoalsMet={finish} />
        <LessonHeader
          lesson={lesson}
          course={course}
          chapter={ctx.chapter}
          chapterNo={ctx.chapterNo}
          position={ctx.position}
          total={ctx.total}
          prev={ctx.prev}
          next={ctx.next}
          nextLocked={ctx.nextLocked}
          gate={ctx.gate}
          onGo={(l) => goLesson(l.id)}
          onQuiz={(a: Assessment) => goQuiz(a.id)}
          bookmarked={ctx.bookmarked}
          onBookmark={onBookmark}
          download={download}
          onRemoveDownload={removeDl}
          onNote={() => {
            setTab('notes');
            setComposeTick((n) => n + 1);
          }}
          onMore={() => setMoreOpen(true)}
        />
        <TabHost<LabTab> items={tabs} value={tab} onChange={setTab} fill="yara">
          {(height) =>
            tab === 'points' ? (
              <KeyPointsPanel points={lesson.points} summary={lesson.summary} />
            ) : tab === 'outline' ? (
              <OutlinePanel courseId={course.id} currentId={lesson.id} onSelect={goLesson} onQuiz={goQuiz} />
            ) : tab === 'notes' ? (
              <NotesPanel lessonId={lesson.id} composeTick={composeTick} />
            ) : (
              <YaraPanel lessonId={lesson.id} height={height} />
            )
          }
        </TabHost>
      </StateSwitch>

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title={t('lesson.more.title')}>
        <ListGroup>
          {completed ? (
            <ListRow leading={<IconTile icon={CheckCircle2} tone="green" />} title={t('common.status.lesson.completed')} subtitle={lesson.completedAt ? t('lesson.more.completedOn', { when: fmt.dateLong(lesson.completedAt) }) : undefined} />
          ) : (
            <ListRow
              leading={<IconTile icon={CheckCircle2} tone="cyan" />}
              title={t('lesson.more.markDone')}
              subtitle={t('lesson.more.markDoneHint', { xp: lesson.xp })}
              trailing={markDone.pending ? <Spinner className="text-ink3" /> : undefined}
              onClick={() => !markDone.pending && markDone.run()}
            />
          )}
          <ListRow leading={<IconTile icon={BookOpen} />} title={t('lesson.more.course')} subtitle={L(course.title)} chevron onClick={goCourse} />
        </ListGroup>
      </BottomSheet>

      <CompletionSheet
        data={completion}
        lesson={lesson}
        course={course}
        progress={ctx.progress}
        step={ctx.step}
        autoplay={autoplayNext}
        onClose={() => setCompletion(null)}
        onStep={() => {
          const step = ctx.step;
          setCompletion(null);
          if (step.kind === 'lesson') goLesson(step.lesson.id);
          else if (step.kind === 'quiz') goQuiz(step.assessment.id);
          else goCourse();
        }}
        onCourse={goCourse}
      />
    </Screen>
  );
}
