import { listTopics } from "./catalogue";
import { lessonHref } from "./site-nav";

function pathForLesson(id: string): string {
  const lesson = listTopics().flatMap(({ lessons }) => lessons).find((entry) => entry.id === id);
  if (!lesson) throw new Error(`Pilot Lesson "${id}" is not in the Topic catalogue.`);
  return lessonHref(lesson);
}

export const DEFAULT_PILOT_LESSON_PATH = pathForLesson("company-accounts");
const secondPilotLessonPath = pathForLesson("when-a-sale-counts");

// Return to the canonical Lesson; the browser restores its versioned progress.
// Never normalize or forward user-supplied URL components.
export function pilotLessonPath(path: unknown): string | null {
  return path === DEFAULT_PILOT_LESSON_PATH || path === secondPilotLessonPath ? path : null;
}

export function pilotLessonReturnPath(path: unknown): string {
  return pilotLessonPath(path) ?? DEFAULT_PILOT_LESSON_PATH;
}
