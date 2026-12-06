import { useEffect, useState } from 'react';
import { Check, Clock, X } from 'lucide-react';
import { Badge } from '@/components';
import { useT } from '@/i18n';
import type { LiveSession, MeetingTool } from '@/data/types';
import { useSettings } from '@/state/settings';

type Attendance = NonNullable<LiveSession['attendance']>['status'];

const attendanceLook = {
  present: { tone: 'success', icon: Check },
  partial: { tone: 'warning', icon: Clock },
  absent: { tone: 'danger', icon: X },
} as const;

/** Attendance result — always colour + icon + word. */
export function AttendanceBadge({ status }: { status: Attendance }) {
  const t = useT();
  const look = attendanceLook[status];
  return (
    <Badge tone={look.tone} icon={look.icon}>
      {t(`common.status.attendance.${status}`)}
    </Badge>
  );
}

/** Product names of the meeting apps — not translated. */
export const toolName: Record<MeetingTool, string> = { zoom: 'Zoom', meet: 'Google Meet', teams: 'Teams' };

export const isJoined = (s: LiveSession | undefined) => s?.status === 'live' && !!s.attendance?.joinedAt;

/** Current time, refreshed on an interval (cleared on unmount). */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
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

export const roomPath = (id: string) => `/learning/live/${id}/room`;
export const detailsPath = (id: string) => `/learning/live/${id}`;
export const recordingPath = (id: string) => `/learning/recording/${id}`;
