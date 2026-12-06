import type { RouteObject } from 'react-router-dom';
// Importing the store here guarantees it is created — and the bridge registered — as soon as the app's route tree loads.
import './store';
import { Challenge } from './screens/Challenge';
import { ExamDetail } from './screens/ExamDetail';
import { NationalExams } from './screens/Exams';
import { KnowledgeGaps } from './screens/Gaps';
import { Guidance, MajorDetail } from './screens/Guidance';
import { AttemptHistory, Nudges } from './screens/History';
import { NationalHome } from './screens/Home';
import { GapPractice } from './screens/Practice';
import { NationalProfile } from './screens/Profile';
import { ReferenceDetail, References } from './screens/References';
import { AttemptResult } from './screens/Result';
import { AttemptReview } from './screens/Review';
import { ExamRunner } from './screens/Runner';
import { ThreadScreen, Threads } from './screens/Threads';

export const nationalRoutes: RouteObject[] = [
  { path: '/national', element: <NationalHome /> },
  { path: '/national/profile', element: <NationalProfile /> },
  { path: '/national/exams', element: <NationalExams /> },
  { path: '/national/exams/:examId', element: <ExamDetail /> },
  { path: '/national/attempt/:attemptId', element: <ExamRunner /> },
  { path: '/national/attempt/:attemptId/result', element: <AttemptResult /> },
  { path: '/national/attempt/:attemptId/review', element: <AttemptReview /> },
  { path: '/national/gaps', element: <KnowledgeGaps /> },
  { path: '/national/practice/:chapterId', element: <GapPractice /> },
  { path: '/national/challenge', element: <Challenge /> },
  { path: '/national/references', element: <References /> },
  { path: '/national/references/:id', element: <ReferenceDetail /> },
  { path: '/national/guidance', element: <Guidance /> },
  { path: '/national/guidance/:majorId', element: <MajorDetail /> },
  { path: '/national/threads', element: <Threads /> },
  { path: '/national/threads/:threadId', element: <ThreadScreen /> },
  { path: '/national/history', element: <AttemptHistory /> },
  { path: '/national/nudges', element: <Nudges /> },
];
