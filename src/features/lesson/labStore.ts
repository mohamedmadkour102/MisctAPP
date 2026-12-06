import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { onDemoReset } from '@/state/bridge';
import type { ID } from '@/data/types';

/** What the learner has done in an interactive lesson — kept so progress survives leaving the screen. */
export interface LabProgress {
  /** Hotspot numbers already opened. */
  explored: number[];
  /** The circuit has been completed at least once. */
  closedOnce: boolean;
  resistance: number;
}

export const DEFAULT_RESISTANCE = 4;
export const EMPTY_LAB: LabProgress = { explored: [], closedOnce: false, resistance: DEFAULT_RESISTANCE };

interface LabStore {
  labs: Record<ID, LabProgress>;
  patch: (lessonId: ID, change: (p: LabProgress) => LabProgress) => void;
  clear: () => void;
}

export const useLab = create<LabStore>()(
  persist(
    (set) => ({
      labs: {},
      patch: (lessonId, change) => set((s) => ({ labs: { ...s.labs, [lessonId]: change(s.labs[lessonId] ?? EMPTY_LAB) } })),
      clear: () => set({ labs: {} }),
    }),
    { name: 'misct.lesson', version: 1 },
  ),
);

onDemoReset(() => useLab.getState().clear());
