import type { TopicEntry, LessonEntry } from './catalogue';

// Every page address the frame links to is built here, so a link and the
// route it leads to cannot drift apart. This file imports only types from
// the Topic catalogue, so client components can use it without pulling the
// catalogue's copy into the browser.
export const HOME_HREF = '/';
export const TOPICS_HREF = '/topics';
export const ABOUT_HREF = '/about';
export const SIGN_IN_HREF = '/auth/sign-in';
export const SIGN_UP_HREF = `${SIGN_IN_HREF}?mode=signup`;

export function topicHref(topicEntry: Pick<TopicEntry, 'slug'>) {
  return `${TOPICS_HREF}/${topicEntry.slug}`;
}

// A Topic as something to link to: its number, its title and its page. A menu
// row, a button and a Widget's eyebrow all take this shape.
export type TopicLink = { number: number; title: string; href: string };

export function topicLink(topicEntry: Pick<TopicEntry, 'number' | 'title' | 'slug'>): TopicLink {
  return { number: topicEntry.number, title: topicEntry.title, href: topicHref(topicEntry) };
}

// The Topic a Lesson belongs to, as a link.
export function lessonTopicLink(lesson: Pick<LessonEntry, 'topicNumber' | 'topicTitle' | 'topicSlug'>): TopicLink {
  return topicLink({ number: lesson.topicNumber, title: lesson.topicTitle, slug: lesson.topicSlug });
}

export function lessonHref(lesson: Pick<LessonEntry, 'topicSlug' | 'slug'>) {
  return `${TOPICS_HREF}/${lesson.topicSlug}/${lesson.slug}`;
}

// The value for a link's aria-current attribute, or undefined when the link
// does not lead to where the visitor is.
export type NavCurrent = 'page' | 'true' | undefined;

function withoutTrailingSlash(path: string) {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

export function navCurrent(href: string, pathname: string): NavCurrent {
  const path = withoutTrailingSlash(pathname);
  if (path === href) return 'page';
  // Home holds every page, so it is only ever current as the page itself.
  if (href !== '/' && path.startsWith(`${href}/`)) return 'true';
  return undefined;
}
