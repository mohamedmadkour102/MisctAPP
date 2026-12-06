import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce, type Draft } from 'immer';
import { DB_VERSION, buildDb } from '@/data/build';
import { syncDerived } from '@/data/derive';
import type { Db, ScenarioId } from '@/data/types';
import { daysBetween, parseDay, relIso, shiftDatesDeep } from '@/lib/time';
import { runResetters } from './bridge';
import { useDemo } from './demo';

/**
 * The mock backend: one normalised, persisted dataset. Screens read it with useDb(selector) and
 * change it through the functions in state/actions.ts (or mutate() for module-local changes).
 */
export const useDb = create<Db>()(
  persist(() => buildDb(useDemo.getState().scenario), {
    name: 'misct.db',
    version: DB_VERSION,
    migrate: () => buildDb(useDemo.getState().scenario),
  }),
);

export const getDb = () => useDb.getState();

/** Apply a change with an immer draft. Derived fields (XP total, streak, certificates) are re-synced. */
export function mutate(recipe: (draft: Draft<Db>) => void, opts: { sync?: boolean } = {}) {
  useDb.setState(
    produce((draft: Draft<Db>) => {
      recipe(draft);
      if (opts.sync !== false) syncDerived(draft as Db);
    }),
  );
}

/** Restore the original dataset of a scenario (also clears feature-local stores). */
export function resetDemo(scenario: ScenarioId = useDemo.getState().scenario) {
  useDb.setState(buildDb(scenario), true);
  runResetters(scenario);
}

/**
 * Keep the demo "current": when it is reopened on a later day every date moves forward by the same
 * number of days, and sessions pinned to "now" (live / starting soon) are re-pinned.
 */
export function reanchor() {
  const state = getDb();
  const now = new Date();
  const delta = daysBetween(parseDay(state.meta.anchorDay), now);
  let next = delta > 0 ? shiftDatesDeep(state, delta) : state;
  const sessions = { ...next.sessions };
  let changed = delta > 0;
  for (const s of Object.values(sessions)) {
    if (s.relMin == null || (s.status !== 'live' && s.status !== 'upcoming') || s.attendance?.joinedAt) continue;
    sessions[s.id] = { ...s, startsAt: relIso({ min: s.relMin }, now) };
    changed = true;
  }
  if (!changed) return;
  next = { ...next, sessions };
  useDb.setState(next, true);
}

reanchor();
