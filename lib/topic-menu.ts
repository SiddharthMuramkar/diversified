import { availableLessonCount, listTopics, type TopicEntry } from './catalogue';
import { topicLink, type TopicLink } from './site-nav';

// One row of the Topics menu. Plain data, so a server component can hand
// the five rows to a client component without sending the whole catalogue.
export type TopicMenuEntry = TopicLink & { availability: string };

// The line shown beside a Topic wherever its progress is summed up.
export function lessonAvailability(topicEntry: TopicEntry) {
  return `${availableLessonCount(topicEntry)} of ${topicEntry.lessons.length} Lessons available`;
}

// The catalogue-wide availability sentence used on every page.
export function catalogueAvailability() {
  const topics = listTopics();
  const lessons = topics.flatMap((topicEntry) => topicEntry.lessons);
  const available = topics.reduce((sum, topicEntry) => sum + availableLessonCount(topicEntry), 0);
  return `${available} of ${lessons.length} Lessons available across ${topics.length} Topics`;
}

// What the Topics menu shows, in catalogue order.
export function topicMenuEntries(): TopicMenuEntry[] {
  return listTopics().map((topicEntry) => ({ ...topicLink(topicEntry), availability: lessonAvailability(topicEntry) }));
}
