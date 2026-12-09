import { useEffect, useMemo, useState } from 'react';
import { useSettings } from '@/state/settings';
import { useParentLink, type ParentRequest } from '../parent';
import { buildBoard, type Board, type Journey } from './logic';
import { useTransport } from './store';
import type { Place } from './types';

/** The current time, refreshed every `everyMs`. */
export function useNow(everyMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

/** True when the learner (or the device) asked for reduced motion. */
export function useReducedMotion(): boolean {
  const pref = useSettings((s) => s.reduceMotion);
  const [system, setSystem] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setSystem(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return pref || system;
}

/** Today's journeys, the next ones and the last completed one, kept current as the clock moves. */
export function useBoard(everyMs = 15_000): { board: Board; now: Date } {
  const st = useTransport();
  const now = useNow(everyMs);
  const board = useMemo(() => buildBoard(st, now), [st, now]);
  return { board, now };
}

export interface DropoffView {
  place: Place;
  /** pending = the parent has not answered yet; approved = it applies to the journey. */
  status: 'pending' | 'approved';
  request?: ParentRequest;
}

/** The other drop-off asked for on this journey, if any. A withdrawn request counts as none. */
export function useDropoff(journey: Journey | undefined): DropoffView | undefined {
  const places = useTransport((s) => s.places);
  const dropoff = journey?.override?.dropoff;
  const request = useParentLink((s) => (dropoff ? s.requests.find((r) => r.id === dropoff.requestId) : undefined));
  if (!dropoff) return undefined;
  const place = places.find((p) => p.id === dropoff.placeId);
  if (!place) return undefined;
  if (dropoff.approved) return { place, status: 'approved', request };
  return request?.status === 'pending' ? { place, status: 'pending', request } : undefined;
}
