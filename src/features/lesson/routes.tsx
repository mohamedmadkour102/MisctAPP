import type { RouteObject } from 'react-router-dom';
import { DownloadsScreen } from './DownloadsScreen';
import { LessonScreen } from './LessonScreen';
import { RecordingScreen } from './RecordingScreen';

export const lessonRoutes: RouteObject[] = [
  { path: '/learning/lesson/:lessonId', element: <LessonScreen /> },
  { path: '/learning/recording/:sessionId', element: <RecordingScreen /> },
  { path: '/account/downloads', element: <DownloadsScreen /> },
];
