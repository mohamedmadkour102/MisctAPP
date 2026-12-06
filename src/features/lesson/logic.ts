import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@/components';
import { useT } from '@/i18n';
import { addDownload, addStudyMinutes } from '@/state/actions';
import { mutate, useDb } from '@/state/db';
import { useDemo } from '@/state/demo';
import { derive } from '@/state/selectors';
import type { Assessment, Db, ID, Lesson } from '@/data/types';
import type { SimMedia } from './useSimMedia';

/* ───────────── Locks and "what next" ───────────── */

/**
 * The first unit quiz the learner still has to pass before `lesson`'s unit opens.
 * With `inclusive`, the quiz of the lesson's own unit counts too (used after the last lesson).
 */
export function gateFor(db: Db, lesson: Lesson, inclusive = false): Assessment | undefined {
  const course = db.courses[lesson.courseId];
  if (!course) return undefined;
  const idx = course.chapters.findIndex((c) => c.id === lesson.chapterId);
  const upTo = inclusive ? idx + 1 : idx;
  for (let i = 0; i < upTo; i++) {
    const id = course.chapters[i].assessmentId;
    if (id && db.assessments[id] && !derive.hasPassed(db, id)) return db.assessments[id];
  }
  return undefined;
}

export type NextStep = { kind: 'lesson'; lesson: Lesson } | { kind: 'quiz'; assessment: Assessment } | { kind: 'course' };

/** Where the learner should go once this lesson is done. */
export function nextStepOf(db: Db, lesson: Lesson): NextStep {
  const { next } = derive.adjacentLessons(db, lesson.id);
  if (next && !derive.isLessonLocked(db, next)) return { kind: 'lesson', lesson: next };
  const gate = next ? gateFor(db, next) : gateFor(db, lesson, true);
  return gate ? { kind: 'quiz', assessment: gate } : { kind: 'course' };
}

/** Position to resume from: unfinished lessons continue, finished ones start over. */
export function resumePoint(positionSec: number, durationSec: number, finished: boolean): number {
  if (finished || positionSec <= 0 || positionSec >= durationSec - 1) return 0;
  return positionSec;
}

/* ───────────── Saving progress ───────────── */

/**
 * Persists the playhead like a real player would: every ~5 s of playback, on pause, when a seek
 * ends and on unmount. Time actually spent watching is added to today's study minutes.
 * Nothing is written until the learner has pressed play or moved the playhead.
 */
export function usePositionSaver(media: SimMedia, save: (sec: number) => void): { onSeekCommit: () => void } {
  const { getTime, playing, currentTime } = media;
  const saveRef = useRef(save);
  saveRef.current = save;
  const touched = useRef(false);
  const watchFrom = useRef<number | null>(null);
  const watched = useRef(0);
  const seekTimer = useRef<number>();

  const tally = useCallback((keepRunning: boolean) => {
    const now = performance.now();
    if (watchFrom.current != null) watched.current += Math.min(10, Math.max(0, (now - watchFrom.current) / 1000));
    watchFrom.current = keepRunning ? now : null;
  }, []);
  const flushStudy = useCallback((force: boolean) => {
    if (watched.current < (force ? 5 : 30)) return;
    const minutes = watched.current / 60;
    watched.current = 0;
    mutate((d) => addStudyMinutes(d, minutes));
  }, []);
  const commit = useCallback(() => {
    if (touched.current) saveRef.current(getTime());
  }, [getTime]);

  const bucket = Math.floor(currentTime / 5);
  useEffect(() => {
    if (!playing) return;
    tally(true);
    flushStudy(false);
    commit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bucket]);

  useEffect(() => {
    if (playing) {
      touched.current = true;
      watchFrom.current = performance.now();
      return;
    }
    tally(false);
    flushStudy(true);
    commit();
  }, [playing, tally, flushStudy, commit]);

  useEffect(
    () => () => {
      window.clearTimeout(seekTimer.current);
      tally(false);
      flushStudy(true);
      commit();
    },
    [tally, flushStudy, commit],
  );

  const onSeekCommit = useCallback(() => {
    touched.current = true;
    window.clearTimeout(seekTimer.current);
    seekTimer.current = window.setTimeout(commit, 350);
  }, [commit]);

  return { onSeekCommit };
}

/* ───────────── Download simulation ───────────── */

const DOWNLOAD_MS = 2600;

/** A determinate, cancellable "download" that ends by recording the lesson in db.downloads. */
export function useDownloadSim(lessonId: ID, onDone?: () => void) {
  const t = useT();
  const downloaded = useDb((s) => s.downloads.some((d) => d.lessonId === lessonId));
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<number>();
  const done = useRef(onDone);
  done.current = onDone;

  const stop = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    if (timer.current !== undefined || downloaded) return;
    const forced = useDemo.getState().forced;
    if (forced === 'offline') return toast(t('common.offlineAction'), { tone: 'offline' });
    if (forced === 'error') return toast(t('common.actionFailed'), { tone: 'danger' });
    const began = performance.now();
    setProgress(0);
    timer.current = window.setInterval(() => {
      const x = Math.min(1, (performance.now() - began) / DOWNLOAD_MS);
      // quick start, slower finish — the way a real transfer settles
      const p = (1 - Math.pow(1 - x, 1.6)) * 100;
      if (x >= 1) {
        stop();
        setProgress(null);
        addDownload(lessonId);
        done.current?.();
      } else {
        setProgress(p);
      }
    }, 80);
  }, [downloaded, lessonId, stop, t]);

  const cancel = useCallback(() => {
    stop();
    setProgress(null);
  }, [stop]);

  return { downloaded, progress, start, cancel };
}

/** "24 MB" / "1.2 GB" */
export function sizeLabel(t: (key: string, params?: Record<string, string | number>) => string, mb: number): string {
  return mb >= 1024 ? t('lesson.size.gb', { n: (mb / 1024).toFixed(1) }) : t('lesson.size.mb', { n: Math.round(mb) });
}
