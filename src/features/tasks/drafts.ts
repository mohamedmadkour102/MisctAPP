import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FileRef, ID } from '@/data/types';
import { onDemoReset } from '@/state/bridge';

/** Unsent assignment work, kept on the device so a refresh or a phone call does not lose it. */
export interface AssignmentDraft {
  text: string;
  files: FileRef[];
  link: string;
}
export const emptyDraft: AssignmentDraft = { text: '', files: [], link: '' };

interface DraftStore {
  drafts: Record<ID, AssignmentDraft>;
  patch: (id: ID, patch: Partial<AssignmentDraft>) => void;
  clear: (id: ID) => void;
}

export const useDrafts = create<DraftStore>()(
  persist(
    (set) => ({
      drafts: {},
      patch: (id, patch) => set((s) => ({ drafts: { ...s.drafts, [id]: { ...emptyDraft, ...s.drafts[id], ...patch } } })),
      clear: (id) =>
        set((s) => {
          const next = { ...s.drafts };
          delete next[id];
          return { drafts: next };
        }),
    }),
    { name: 'misct.tasks', version: 1 },
  ),
);

onDemoReset(() => useDrafts.setState({ drafts: {} }));
