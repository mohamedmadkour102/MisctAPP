import type { RouteObject } from 'react-router-dom';
import { AssessmentIntroScreen } from './AssessmentIntroScreen';
import { AssessmentRunner } from './AssessmentRunner';
import { AssignmentScreen } from './AssignmentScreen';
import { AttemptResultScreen } from './AttemptResultScreen';
import { AttemptReviewScreen } from './AttemptReviewScreen';
import { ExerciseIntroScreen } from './ExerciseIntroScreen';
import { ExerciseRunner } from './ExerciseRunner';

/** Tasks: assignments, assessments (quizzes / tests / exams) and practice exercises. */
export const tasksRoutes: RouteObject[] = [
  { path: '/learning/assignment/:id', element: <AssignmentScreen /> },
  { path: '/learning/assessment/:id', element: <AssessmentIntroScreen /> },
  { path: '/learning/assessment/:id/run', element: <AssessmentRunner /> },
  { path: '/learning/exercise/:id', element: <ExerciseIntroScreen /> },
  { path: '/learning/exercise/:id/run', element: <ExerciseRunner /> },
  { path: '/learning/attempt/:attemptId', element: <AttemptResultScreen /> },
  { path: '/learning/attempt/:attemptId/review', element: <AttemptReviewScreen /> },
];
