import { ClipboardCheck, FileText, GraduationCap, HeartHandshake, School, TreePalm, Video, VideoOff, type LucideIcon } from 'lucide-react';
import type { CalendarItem, CalendarKind } from '@/data/types';
import { addDays, dayKey, startOfDay } from '@/lib/time';

export type KindFilter = 'all' | 'live' | 'assignment' | 'assessment' | 'school' | 'life';
export const kindFilters: KindFilter[] = ['all', 'live', 'assignment', 'assessment', 'school', 'life'];

interface KindMeta {
  /** Fill class for dots and the marker bar. */
  dot: string;
  icon: LucideIcon;
  tile: 'cyan' | 'red' | 'orange' | 'navy' | 'slate' | 'green' | 'amber';
  group: Exclude<KindFilter, 'all'>;
}

/** Colour is never the only signal: every kind also has its own icon and label (calendar.kind.*). */
export const kindMeta: Record<CalendarKind, KindMeta> = {
  live: { dot: 'bg-cyan', icon: Video, tile: 'cyan', group: 'live' },
  missed: { dot: 'bg-danger', icon: VideoOff, tile: 'red', group: 'live' },
  assignment: { dot: 'bg-orange', icon: FileText, tile: 'orange', group: 'assignment' },
  assessment: { dot: 'bg-navy-2', icon: ClipboardCheck, tile: 'navy', group: 'assessment' },
  school: { dot: 'bg-ink3', icon: School, tile: 'slate', group: 'school' },
  holiday: { dot: 'bg-success', icon: TreePalm, tile: 'green', group: 'school' },
  exam: { dot: 'bg-warning', icon: GraduationCap, tile: 'amber', group: 'school' },
  life: { dot: 'bg-orange-ink', icon: HeartHandshake, tile: 'orange', group: 'life' },
};

/** Dot colour shown on a filter chip (the chips double as the legend). */
export const filterDot: Record<Exclude<KindFilter, 'all'>, string> = {
  live: kindMeta.live.dot,
  assignment: kindMeta.assignment.dot,
  assessment: kindMeta.assessment.dot,
  school: kindMeta.school.dot,
  life: kindMeta.life.dot,
};

const order: CalendarKind[] = ['live', 'missed', 'assignment', 'assessment', 'exam', 'school', 'holiday', 'life'];

export const applyFilter = (items: CalendarItem[], filter: KindFilter) => (filter === 'all' ? items : items.filter((it) => kindMeta[it.kind].group === filter));

/** Which kinds of event touch each local day (multi-day events mark every day they cover). */
export function kindsByDay(items: CalendarItem[]): Map<string, CalendarKind[]> {
  const sets = new Map<string, Set<CalendarKind>>();
  for (const it of items) {
    const last = dayKey(it.endsAt);
    let day = startOfDay(new Date(it.startsAt));
    for (let i = 0; i < 62 && dayKey(day) <= last; i++, day = addDays(day, 1)) {
      const key = dayKey(day);
      const set = sets.get(key) ?? new Set<CalendarKind>();
      set.add(it.kind);
      sets.set(key, set);
    }
  }
  const out = new Map<string, CalendarKind[]>();
  sets.forEach((set, key) => out.set(key, order.filter((k) => set.has(k))));
  return out;
}

/** Midday of a local day — keeps day labels stable when the display time zone differs from the device. */
export const noon = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
