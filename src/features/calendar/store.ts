import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { onDemoReset } from '@/state/bridge';

export type CalendarView = 'week' | 'month';

interface CalendarStore {
  view: CalendarView;
  /** Calendar item ids (`cal-<source id>`) the learner copied to the phone calendar. Simulated. */
  added: Record<string, true>;
}

export const useCalendarPrefs = create<CalendarStore>()(persist((): CalendarStore => ({ view: 'week', added: {} }), { name: 'misct.calendar', version: 1 }));

onDemoReset(() => useCalendarPrefs.setState({ added: {} }));

export const setCalendarView = (view: CalendarView) => useCalendarPrefs.setState({ view });

/** Adds or removes an item from the (simulated) phone calendar. Returns true when it is now added. */
export function togglePhoneCalendar(itemId: string): boolean {
  const { added } = useCalendarPrefs.getState();
  const on = !added[itemId];
  const next = { ...added };
  if (on) next[itemId] = true;
  else delete next[itemId];
  useCalendarPrefs.setState({ added: next });
  return on;
}

/** Calendar item id of a live session (matches derive.calendarItems). */
export const sessionCalendarId = (sessionId: string) => `cal-${sessionId}`;
