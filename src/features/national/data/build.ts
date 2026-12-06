import type { LText } from '@/data/types';
import { chapterById } from './subjects';
import type { Difficulty, NQuestion } from './types';

/** An option written once (a formula or a number) or as an [English, Arabic] pair. */
export type Opt = string | [string, string];

export function q(
  id: string,
  chapterId: string,
  standardId: string,
  difficulty: Difficulty,
  stem: LText,
  options: [Opt, Opt, Opt, Opt],
  answer: 0 | 1 | 2 | 3,
  hint: LText,
  explanation: LText,
): NQuestion {
  return {
    id,
    subjectId: chapterById[chapterId].subjectId,
    chapterId,
    standardId,
    difficulty,
    stem,
    options: options.map((o) => (typeof o === 'string' ? { en: o, ar: o } : { en: o[0], ar: o[1] })),
    answer,
    hint,
    explanation,
  };
}
