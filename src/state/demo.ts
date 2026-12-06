import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ScenarioId } from '@/data/types';

/** Presentation / QA controls. Lives outside the learner product; persisted so parent shell and app frame stay in sync. */
export type DevicePreview = 'm360' | 'm390' | 'm430' | 'tablet' | 'browser';
export type ForcedState = 'none' | 'loading' | 'empty' | 'error' | 'offline' | 'restricted';

interface DemoStore {
  device: DevicePreview;
  forced: ForcedState;
  scenario: ScenarioId;
  panelOpen: boolean;
  set: (patch: Partial<Pick<DemoStore, 'device' | 'forced' | 'scenario' | 'panelOpen'>>) => void;
}

export const useDemo = create<DemoStore>()(
  persist(
    (set) => ({
      device: 'm390',
      forced: 'none',
      scenario: 'active',
      panelOpen: true,
      set: (patch) => set(patch),
    }),
    { name: 'misct.demo', version: 1 },
  ),
);
