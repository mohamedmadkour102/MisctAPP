import type { ISO, LText, ScenarioId } from '@/data/types';

/**
 * Loose coupling between the core app and self-contained feature modules (National Exams keeps its
 * own persisted store). A module registers what the rest of the app may ask of it; consumers must
 * cope with it being absent.
 */
export interface NationalSummary {
  /** false → the learner has no access (module hidden / restricted). */
  available: boolean;
  examsAvailable: number;
  attemptsCount: number;
  /** 0–100 average mastery across chapters, when at least one exam has been taken. */
  averageMastery?: number;
  lastScorePercent?: number;
  /** An exam the learner started and has not submitted. */
  activeAttempt?: { id: string; title: LText; deadline: ISO; answered: number; total: number; link: string };
  nextStep?: LText;
  weakChaptersCount?: number;
}

export interface ExternalGradeRow {
  id: string;
  title: LText;
  at: ISO;
  percent: number;
  passed: boolean;
  link: string;
}

interface Bridge {
  nationalSummary?: () => NationalSummary;
  nationalGrades?: () => ExternalGradeRow[];
}

export const bridge: Bridge = {};

type ResetFn = (scenario: ScenarioId) => void;
const resetters: ResetFn[] = [];
/** Feature-local persisted stores register here so "Reset demo" and scenario switches reach them. */
export function onDemoReset(fn: ResetFn) {
  resetters.push(fn);
}
export function runResetters(scenario: ScenarioId) {
  resetters.forEach((fn) => fn(scenario));
}
