import { listTopics, nearestAvailableLesson } from './catalogue';
import { catalogueAvailability } from './topic-menu';
import { lessonPosition } from './topic-pages';
import { topicLink, lessonTopicLink, lessonHref, type TopicLink } from './site-nav';

// What the landing page reads from the Topic catalogue. Nothing here names a
// Topic by its slug for a link: the first Topic is the first in the
// catalogue, and the Lesson to try is whichever one is Available. Reads the
// catalogue, so call it on the server.

export type LandingCalls = {
  /** Where "start learning" leads: the first Topic on the path. */
  firstTopic: TopicLink;
  /** The Available Lesson nearest the start of the path, if there is one. */
  availableLesson: { position: string; title: string; href: string } | undefined;
  /** The catalogue-wide availability sentence. */
  total: string;
};

export function landingCalls(): LandingCalls {
  const topics = listTopics();
  const lessons = topics.flatMap((topicEntry) => topicEntry.lessons);
  const [firstTopic] = topics;
  const [firstLesson] = lessons;
  if (!firstTopic || !firstLesson) throw new Error('The Topic catalogue is empty.');
  const available = nearestAvailableLesson(firstLesson);
  return {
    firstTopic: topicLink(firstTopic),
    availableLesson: available && { position: lessonPosition(available), title: available.title, href: lessonHref(available) },
    total: catalogueAvailability(),
  };
}

// The four Widgets on the landing page, in the order they are shown. Each
// belongs to the Topic that teaches its idea; `lessonSlug` is the Lesson that
// ties it there, so the Topic is looked up, not written twice.
//
// The two short Widgets come first and the two chart Widgets after them. Side
// by side, a row then holds two Widgets of about the same height, and no short
// panel is stretched to match a tall one.
const slots = [
  { id: 'present-value', lessonSlug: 'present-value' },
  { id: 'basis-points', lessonSlug: 'basis-points' },
  { id: 'compound-growth', lessonSlug: 'compound-growth' },
  { id: 'diversification', lessonSlug: 'two-investments' },
] as const;

export type LandingWidgetId = (typeof slots)[number]['id'];

export type LandingWidgetSlot = {
  id: LandingWidgetId;
  /** The Topic that teaches the Widget's idea. */
  topicLink: TopicLink;
};

export function landingWidgetSlots(): LandingWidgetSlot[] {
  const lessons = listTopics().flatMap((topicEntry) => topicEntry.lessons);
  return slots.map(({ id, lessonSlug }) => {
    const lesson = lessons.find(({ slug }) => slug === lessonSlug);
    if (!lesson) throw new Error(`The landing Widget "${id}" points at a Lesson that is not in the Topic catalogue: "${lessonSlug}".`);
    return { id, topicLink: lessonTopicLink(lesson) };
  });
}
