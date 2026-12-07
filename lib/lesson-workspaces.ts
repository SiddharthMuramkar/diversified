import type { ReactNode } from 'react';
import type { LessonEntry } from './catalogue';
import { engineLessons } from './engine-lessons';
import { LESSON_ID } from './lesson';
import type { TopicLink } from './site-nav';

// Registered workspaces may be reviewed locally or on Vercel Preview
// before their Lesson becomes Available.
export const pilotWorkspaceIds: readonly string[] = ['company-accounts', 'when-a-sale-counts'];
export const lessonWorkspaceIds: readonly string[] = [
  LESSON_ID,
  ...pilotWorkspaceIds,
  ...engineLessons.map(({ id }) => id).filter((id) => !pilotWorkspaceIds.includes(id)),
];

export function isPilotLessonWorkspace(lessonId: string): boolean {
  return pilotWorkspaceIds.includes(lessonId);
}

// What the Lesson page hands every Lesson workspace.
export type LessonWorkspaceProps = {
  nextLessonHref?: string;
  // The Lesson bar (app/_topics/lesson-bar.tsx), shown above the panes: the
  // breadcrumb trail ending in the Lesson title, as the page's h1 with the id
  // "lesson-title", then the Lesson's position, minutes and status. The page
  // renders it from the Topic catalogue, so the catalogue's copy stays on the
  // server. A workspace with controls for the bar wraps it in LessonBarActions.
  heading: ReactNode;
  // The Lesson's Topic, for the eyebrow of its Widgets.
  topicLink: TopicLink;
};

export function hasLessonWorkspace(lessonId: string): boolean {
  return lessonWorkspaceIds.includes(lessonId);
}

export function canOpenLessonWorkspace(lesson: Pick<LessonEntry, 'id' | 'status'>): boolean {
  return hasLessonWorkspace(lesson.id) && (
    lesson.status === 'Available' ||
    process.env.VERCEL_ENV === 'preview' ||
    (process.env.VERCEL_ENV !== 'production' && process.env.NODE_ENV === 'development')
  );
}
