import type { LessonEntry } from "@/lib/catalogue";
import { lessonPosition } from "@/lib/topic-pages";
import LessonMinutes from "./lesson-minutes";
import LessonStatusTag from "./lesson-status-tag";

// The Lesson's position, minutes and status: the quiet tag at the end of the
// Lesson bar.
export default function LessonPosition({ lesson }: { lesson: Pick<LessonEntry, "topicNumber" | "number" | "status" | "minutes"> }) {
  return (
    <p className="lesson-position">
      <span>{lessonPosition(lesson)}</span>
      <LessonMinutes minutes={lesson.minutes} />
      <LessonStatusTag status={lesson.status} />
    </p>
  );
}
