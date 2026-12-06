import type { TopicEntry, LessonEntry } from './catalogue';
import { TOPICS_HREF, topicHref, lessonHref } from './site-nav';

// The words the Topic and Lesson pages share. This file imports only types
// from the Topic catalogue, so client components can use it without pulling
// the catalogue's copy into the browser.

// Where a Lesson sits on the path: "Topic 2 · Lesson 2".
export function lessonPosition(lesson: Pick<LessonEntry, 'topicNumber' | 'number'>) {
  return `Topic ${lesson.topicNumber} · Lesson ${lesson.number}`;
}

// One step of a breadcrumb trail. The last step is the page being viewed.
export type Crumb = { label: string; href: string };

export function topicsTrail(): Crumb[] {
  return [{ label: 'Topics', href: TOPICS_HREF }];
}

export function topicTrail(topicEntry: Pick<TopicEntry, 'slug' | 'title'>): Crumb[] {
  return [...topicsTrail(), { label: topicEntry.title, href: topicHref(topicEntry) }];
}

export function lessonTrail(lesson: Pick<LessonEntry, 'topicSlug' | 'topicTitle' | 'slug' | 'title'>): Crumb[] {
  return [
    ...topicTrail({ slug: lesson.topicSlug, title: lesson.topicTitle }),
    { label: lesson.title, href: lessonHref(lesson) },
  ];
}
