import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * A simulated media element. There is no video file in the prototype, so this hook plays the role of
 * <video>: it owns the clock (driven by requestAnimationFrame), the play state, the playback rate and
 * a believable buffer, and exposes the same verbs a real player would call.
 */
export interface SimMedia {
  /** Clock for rendering — refreshed about ten times a second while playing. */
  currentTime: number;
  duration: number;
  playing: boolean;
  rate: number;
  /** Reached the end and has not been restarted or scrubbed back. */
  ended: boolean;
  /** Stalled for a moment after seeking past the buffered range. */
  buffering: boolean;
  /** Seconds of media available from the start. */
  buffered: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (sec: number) => void;
  seekBy: (deltaSec: number) => void;
  setRate: (rate: number) => void;
  /** Frame-accurate clock for callers that cannot wait for a render (saving progress, stamping notes). */
  getTime: () => number;
}

export interface SimMediaOptions {
  initialTime?: number;
  initialRate?: number;
  /** A downloaded lesson is available in full and never stalls. */
  fullyBuffered?: boolean;
  autoplay?: boolean;
  onEnded?: () => void;
}

const PAINT_STEP = 0.1; // seconds of media between two renders
const MAX_FRAME = 0.25; // a frame longer than this means the tab was hidden: do not jump ahead
const STALL_MS = 480;

export function useSimMedia(durationSec: number, opts: SimMediaOptions = {}): SimMedia {
  const duration = Math.max(1, durationSec);
  const clamp = useCallback((v: number) => Math.max(0, Math.min(duration, v)), [duration]);

  const timeRef = useRef(clamp(opts.initialTime ?? 0));
  const rateRef = useRef(opts.initialRate && opts.initialRate > 0 ? opts.initialRate : 1);
  const full = !!opts.fullyBuffered;
  const fullRef = useRef(full);
  fullRef.current = full;
  const bufferedRef = useRef(full ? duration : Math.min(duration, timeRef.current + Math.max(12, duration * 0.06)));
  const onEnded = useRef(opts.onEnded);
  onEnded.current = opts.onEnded;
  const stallTimer = useRef<number>();

  const [currentTime, setCurrentTime] = useState(timeRef.current);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(rateRef.current);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [buffered, setBuffered] = useState(bufferedRef.current);

  /* The clock. */
  useEffect(() => {
    if (!playing || buffering) return;
    let raf = 0;
    let last = performance.now();
    let painted = timeRef.current;
    const tick = (now: number) => {
      const dt = Math.min(MAX_FRAME, Math.max(0, (now - last) / 1000));
      last = now;
      const next = Math.min(duration, timeRef.current + dt * rateRef.current);
      timeRef.current = next;
      if (next >= duration) {
        setCurrentTime(duration);
        setPlaying(false);
        setEnded(true);
        onEnded.current?.();
        return;
      }
      if (Math.abs(next - painted) >= PAINT_STEP) {
        painted = next;
        setCurrentTime(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, buffering, duration]);

  /* The buffer: keeps a lead ahead of the playhead, like a stream being fetched. */
  useEffect(() => {
    if (full) {
      bufferedRef.current = duration;
      setBuffered(duration);
      return;
    }
    const id = window.setInterval(() => {
      const target = Math.min(duration, timeRef.current + Math.max(40, duration * 0.22));
      if (bufferedRef.current >= target) return;
      bufferedRef.current = Math.min(target, bufferedRef.current + Math.max(3, duration * 0.025));
      setBuffered(bufferedRef.current);
    }, 450);
    return () => window.clearInterval(id);
  }, [full, duration]);

  useEffect(() => () => window.clearTimeout(stallTimer.current), []);

  const seek = useCallback(
    (sec: number) => {
      // Never park exactly on the end: the last instant has to be played for the media to "end".
      const t = Math.min(clamp(sec), Math.max(0, duration - 0.12));
      timeRef.current = t;
      setCurrentTime(t);
      setEnded(false);
      if (!fullRef.current && t > bufferedRef.current + 0.5) {
        bufferedRef.current = t;
        setBuffered(t);
        setBuffering(true);
        window.clearTimeout(stallTimer.current);
        stallTimer.current = window.setTimeout(() => setBuffering(false), STALL_MS);
      }
    },
    [clamp, duration],
  );

  const play = useCallback(() => {
    if (timeRef.current >= duration - 0.05) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    setEnded(false);
    setPlaying(true);
  }, [duration]);

  const pause = useCallback(() => setPlaying(false), []);

  const playingRef = useRef(playing);
  playingRef.current = playing;
  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [pause, play]);

  const seekBy = useCallback((delta: number) => seek(timeRef.current + delta), [seek]);

  const setRate = useCallback((r: number) => {
    if (!(r > 0)) return;
    rateRef.current = r;
    setRateState(r);
  }, []);

  const getTime = useCallback(() => timeRef.current, []);

  const autoplay = !!opts.autoplay;
  useEffect(() => {
    if (autoplay) play();
    // Only on mount: a later prop change must not restart playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useMemo(
    () => ({ currentTime, duration, playing, rate, ended, buffering, buffered, play, pause, toggle, seek, seekBy, setRate, getTime }),
    [currentTime, duration, playing, rate, ended, buffering, buffered, play, pause, toggle, seek, seekBy, setRate, getTime],
  );
}
