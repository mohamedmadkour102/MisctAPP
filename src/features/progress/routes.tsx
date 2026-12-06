import type { RouteObject } from 'react-router-dom';
import { AttendanceScreen } from './AttendanceScreen';
import { CertificateDetailScreen } from './CertificateDetailScreen';
import { CertificatesScreen } from './CertificatesScreen';
import { CourseGradesScreen } from './CourseGradesScreen';
import { GradesScreen } from './GradesScreen';
import { LeaderboardScreen } from './LeaderboardScreen';
import { ProgressHome } from './ProgressHome';
import { XpScreen } from './XpScreen';

export const progressRoutes: RouteObject[] = [
  { path: '/progress', element: <ProgressHome /> },
  { path: '/progress/grades', element: <GradesScreen /> },
  { path: '/progress/grades/course/:courseId', element: <CourseGradesScreen /> },
  { path: '/progress/attendance', element: <AttendanceScreen /> },
  { path: '/progress/xp', element: <XpScreen /> },
  { path: '/progress/leaderboard', element: <LeaderboardScreen /> },
  { path: '/progress/certificates', element: <CertificatesScreen /> },
  { path: '/progress/certificates/:id', element: <CertificateDetailScreen /> },
];
