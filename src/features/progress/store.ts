import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ID, ISO } from '@/data/types';
import { onDemoReset } from '@/state/bridge';

/**
 * Feature-local state that should survive a refresh: which certificates the learner has saved to
 * the device. Cleared by "Reset demo" and scenario switches.
 */
interface ProgressLocal {
  /** certificate id → when the PDF was saved */
  downloads: Record<ID, ISO>;
  markDownloaded: (certificateId: ID) => void;
  reset: () => void;
}

export const useProgressLocal = create<ProgressLocal>()(
  persist(
    (set) => ({
      downloads: {},
      markDownloaded: (certificateId) => set((s) => ({ downloads: { ...s.downloads, [certificateId]: new Date().toISOString() } })),
      reset: () => set({ downloads: {} }),
    }),
    { name: 'misct.progress', version: 1 },
  ),
);

onDemoReset(() => useProgressLocal.getState().reset());
