import type { Answer, Question } from '@/data/types';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function normalizeAnswer(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.。]$/, '');
}

export function isAnswered(q: Question, a?: Answer): boolean {
  if (!a) return false;
  if (q.type === 'short') return !!a.text?.trim();
  if (q.type === 'matching') return !!a.pairs && (q.pairs ?? []).every((p) => a.pairs![p.id]);
  return !!a.optionIds?.length;
}

export function isCorrect(q: Question, a?: Answer): boolean {
  if (!a) return false;
  switch (q.type) {
    case 'mcq':
    case 'tf':
      return a.optionIds?.length === 1 && a.optionIds[0] === q.correctOptionIds?.[0];
    case 'multi': {
      const want = new Set(q.correctOptionIds ?? []);
      const got = new Set(a.optionIds ?? []);
      return want.size === got.size && [...want].every((id) => got.has(id));
    }
    case 'short': {
      const got = normalizeAnswer(a.text ?? '');
      return !!got && (q.acceptedAnswers ?? []).some((x) => normalizeAnswer(x) === got);
    }
    case 'matching':
      return (q.pairs ?? []).every((p) => a.pairs?.[p.id] === p.id);
  }
}

export interface ScoreResult {
  results: Record<string, boolean>;
  correctCount: number;
  totalCount: number;
  earnedPoints: number;
  totalPoints: number;
  scorePercent: number;
}

/** The single scoring routine — used for seeded history and for live attempts alike. */
export function scoreQuestions(questions: Question[], answers: Record<string, Answer>): ScoreResult {
  const results: Record<string, boolean> = {};
  let correctCount = 0;
  let earnedPoints = 0;
  let totalPoints = 0;
  for (const q of questions) {
    const ok = isCorrect(q, answers[q.id]);
    results[q.id] = ok;
    totalPoints += q.points;
    if (ok) {
      correctCount++;
      earnedPoints += q.points;
    }
  }
  return { results, correctCount, totalCount: questions.length, earnedPoints, totalPoints, scorePercent: totalPoints ? Math.round((earnedPoints / totalPoints) * 100) : 0 };
}

export function correctAnswer(q: Question): Answer {
  switch (q.type) {
    case 'short':
      return { text: q.acceptedAnswers?.[0] ?? '' };
    case 'matching':
      return { pairs: Object.fromEntries((q.pairs ?? []).map((p) => [p.id, p.id])) };
    default:
      return { optionIds: [...(q.correctOptionIds ?? [])] };
  }
}

/** A plausible wrong answer (seeded history only). */
export function wrongAnswer(q: Question): Answer {
  switch (q.type) {
    case 'short':
      return { text: '?' };
    case 'matching': {
      const ids = (q.pairs ?? []).map((p) => p.id);
      const pairs = Object.fromEntries(ids.map((id) => [id, id]));
      if (ids.length > 1) {
        pairs[ids[0]] = ids[1];
        pairs[ids[1]] = ids[0];
      }
      return { pairs };
    }
    default: {
      const wrong = (q.options ?? []).find((o) => !(q.correctOptionIds ?? []).includes(o.id));
      return { optionIds: wrong ? [wrong.id] : [] };
    }
  }
}
