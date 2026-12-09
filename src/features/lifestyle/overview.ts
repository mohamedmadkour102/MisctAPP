import { useMemo } from 'react';
import { SECTIONS, type AgendaItem, type SectionKey, type SectionSummary } from './kit';
import { useSummary as useSports } from './sports';
import { useSummary as useHealth } from './health';
import { useSummary as useCulture } from './culture';
import { useSummary as useFood } from './food';
import { useSummary as useTravel } from './travel';
import { useSummary as useTransport } from './transport';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface LifestyleOverview {
  sections: Record<SectionKey, SectionSummary>;
  /** Everything dated in the coming week, across the six sections, soonest first. */
  week: AgendaItem[];
  /** Things waiting for the learner, all sections together. */
  waiting: number;
}

/** What the six sections say about themselves, for the hub and the Home entry. */
export function useLifestyleOverview(): LifestyleOverview {
  const sports = useSports();
  const health = useHealth();
  const culture = useCulture();
  const food = useFood();
  const travel = useTravel();
  const transport = useTransport();

  return useMemo(() => {
    const sections: Record<SectionKey, SectionSummary> = { sports, health, culture, food, travel, transport };
    const now = Date.now();
    const week = SECTIONS.flatMap((key) => sections[key].agenda)
      .filter((item) => {
        const at = new Date(item.at).getTime();
        // keep what started in the last hour: "now" is still part of the week
        return at > now - 60 * 60 * 1000 && at < now + WEEK_MS;
      })
      .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    const waiting = SECTIONS.reduce((n, key) => n + (sections[key].badge ?? 0), 0);
    return { sections, week, waiting };
  }, [sports, health, culture, food, travel, transport]);
}
