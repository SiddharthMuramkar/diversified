import { lessonHref } from "./site-nav";

export const FIRST_PILOT_LESSON = lessonHref({ topicSlug: "numbers-and-stats", slug: "company-accounts" });
const SECOND_PILOT_LESSON = lessonHref({ topicSlug: "numbers-and-stats", slug: "when-a-sale-counts" });

// Return to the canonical Lesson; the browser restores its versioned progress.
// Never normalize or forward user-supplied URL components.
export function pilotLessonPath(path: unknown): string | null {
  return path === FIRST_PILOT_LESSON || path === SECOND_PILOT_LESSON ? path : null;
}
