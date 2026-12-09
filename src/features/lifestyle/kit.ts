import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce, type Draft } from 'immer';
import { BadgePercent, Bus, Drama, Dumbbell, HeartPulse, Plane, Utensils, type LucideIcon } from 'lucide-react';
import type { Day, ISO, Lang, ScenarioId } from '@/data/types';
import { useLang } from '@/i18n';
import { dayKey } from '@/lib/time';
import { onDemoReset } from '@/state/bridge';
import { useDemo } from '@/state/demo';

/**
 * Lifestyle — everything about the learner's school life that is not a lesson: sport, health,
 * culture, food, school travel and transport. Each section is a self-contained module with its own
 * persisted store; this file is the small contract they share with the hub.
 */

export type SectionKey = 'sports' | 'health' | 'culture' | 'food' | 'travel' | 'transport';
/** The six sections plus the student card & partner offers, which is not a section of its own. */
export type LifeArea = SectionKey | 'perks';

export const SECTIONS: SectionKey[] = ['sports', 'health', 'culture', 'food', 'travel', 'transport'];

export type LifeTone = 'orange' | 'red' | 'blue' | 'amber' | 'cyan' | 'green' | 'navy';

export const AREA_META: Record<LifeArea, { icon: LucideIcon; tone: LifeTone; path: string }> = {
  sports: { icon: Dumbbell, tone: 'orange', path: '/lifestyle/sports' },
  health: { icon: HeartPulse, tone: 'red', path: '/lifestyle/health' },
  culture: { icon: Drama, tone: 'blue', path: '/lifestyle/culture' },
  food: { icon: Utensils, tone: 'amber', path: '/lifestyle/food' },
  travel: { icon: Plane, tone: 'cyan', path: '/lifestyle/travel' },
  transport: { icon: Bus, tone: 'green', path: '/lifestyle/transport' },
  perks: { icon: BadgePercent, tone: 'navy', path: '/lifestyle/perks' },
};

/** A dated thing in the learner's week: a training session, a trip, a pre-ordered meal, a screening. */
export interface AgendaItem {
  id: string;
  section: SectionKey;
  /** Already localised. */
  title: string;
  detail?: string;
  at: ISO;
  /** In-app route that opens it. */
  link: string;
}

/** What a section tells the hub about itself. Every string is already localised by the section's hook. */
export interface SectionSummary {
  /** The single most useful fact right now, one short line ("Football training today · 3:30 PM"). */
  line: string;
  /** Things waiting for the learner (shown as an orange count). */
  badge?: number;
  /** Dated items in the next seven days, soonest first. */
  agenda: AgendaItem[];
}

/* ───────────── Money ───────────── */

/** School prices are in Jordanian dinar; two decimals are enough for a canteen and a trip fee. */
export function formatMoney(amount: number, lang: Lang): string {
  const n = amount.toFixed(2);
  return lang === 'ar' ? `${n} د.أ` : `JD ${n}`;
}
export function useMoney(): (amount: number) => string {
  const lang = useLang();
  return (amount) => formatMoney(amount, lang);
}

/* ───────────── Section stores ───────────── */

interface Stamp {
  /** Scenario this state was seeded for. */
  scenario_: ScenarioId;
  /** Day the dates inside were last anchored to. */
  seedDay_: Day;
}

/**
 * A persisted store for one section, seeded per demo scenario.
 * - "Reset demo" and scenario switches re-seed it.
 * - Reopened on a later day it is seeded again for that day, so weekdays stay right (what the learner
 *   did the day before is not kept — acceptable for a demo, see ASSUMPTIONS L11).
 *
 * `seed` must use only relative times (relIso from '@/lib/time').
 */
export function createLifeStore<T extends object>(key: string, version: number, seed: (scenario: ScenarioId, now: Date) => T) {
  type Stored = T & Stamp;
  const build = (scenario: ScenarioId): Stored => {
    const now = new Date();
    return { ...seed(scenario, now), scenario_: scenario, seedDay_: dayKey(now) };
  };
  const fresh = () => build(useDemo.getState().scenario);

  const store = create<Stored>()(persist(fresh, { name: `misct.life.${key}`, version, migrate: () => fresh() }));

  onDemoReset((scenario) => store.setState(build(scenario), true));

  try {
    const state = store.getState();
    // Sport, the bus and the canteen follow the school week, so shifting stored dates by whole days
    // (as the main database does) would put Thursday's training on a Saturday: start the day fresh.
    if (state.scenario_ !== useDemo.getState().scenario || state.seedDay_ !== dayKey(new Date())) store.setState(fresh(), true);
  } catch {
    // a stored state this build cannot read is replaced by the seed rather than breaking the app
    store.setState(fresh(), true);
  }

  /** Change the state with an immer draft. */
  const update = (recipe: (draft: Draft<T>) => void) =>
    store.setState(
      (s) =>
        produce(s, (d) => {
          recipe(d as unknown as Draft<T>);
        }),
      true,
    );

  return { use: store, get: (): T => store.getState(), update };
}
