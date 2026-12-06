import { assessmentSeeds, exerciseSeeds } from './assessments';
import { assignmentSeeds } from './assignments';
import { feedbackSeeds, notificationSeeds, threadSeeds } from './communication';
import { courseSeeds } from './courses';
import { bookmarkSeeds, certificateSeeds, noteSeeds, sharedNoteSeeds } from './library';
import { teachers } from './people';
import { progressSeed } from './progress';
import { eventSeeds, sessionSeeds } from './schedule';
import type { ContentBundle } from './seedTypes';
import { classmateSeeds, deviceSeeds, faqSeeds, ticketSeeds } from './support';

export { learnerSeed } from './people';

/** All static, bilingual mock content of the prototype in one bundle. */
export const content: ContentBundle = {
  teachers,
  classmates: classmateSeeds,
  courses: courseSeeds,
  assessments: assessmentSeeds,
  exercises: exerciseSeeds,
  assignments: assignmentSeeds,
  sessions: sessionSeeds,
  events: eventSeeds,
  feedback: feedbackSeeds,
  notifications: notificationSeeds,
  notes: noteSeeds,
  sharedNotes: sharedNoteSeeds,
  bookmarks: bookmarkSeeds,
  threads: threadSeeds,
  tickets: ticketSeeds,
  devices: deviceSeeds,
  certificates: certificateSeeds,
  faq: faqSeeds,
  progress: progressSeed,
};
