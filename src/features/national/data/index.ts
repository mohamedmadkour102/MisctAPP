import { arabicQuestions, englishQuestions } from './questions.languages';
import { mathQuestions } from './questions.math';
import { biologyQuestions, chemistryQuestions, physicsQuestions } from './questions.science';
import type { NQuestion } from './types';

export * from './types';
export * from './subjects';
export * from './exams';
export * from './references';
export * from './majors';
export * from './nudges';

export const questions: NQuestion[] = [...mathQuestions, ...physicsQuestions, ...chemistryQuestions, ...biologyQuestions, ...englishQuestions, ...arabicQuestions];
export const questionById: Record<string, NQuestion> = Object.fromEntries(questions.map((x) => [x.id, x]));
export const questionsByChapter = (chapterId: string): NQuestion[] => questions.filter((x) => x.chapterId === chapterId);

/** i18n keys of the option letters (A–D in English, أ–د in Arabic), like a printed answer sheet. */
export const MARKER_KEYS = ['national.marker.a', 'national.marker.b', 'national.marker.c', 'national.marker.d'] as const;
