import Link from "next/link";
import { previousAndNext, type LessonEntry } from "@/lib/catalogue";
import { lessonPosition } from "@/lib/topic-pages";
import { lessonHref } from "@/lib/site-nav";

// The Lessons just before and just after this one on the whole path. The
// links cross from one Topic into the next, and a side with no Lesson (before
// the first, after the last) shows nothing. Reads the Topic catalogue, so
// render it on the server.
export default function PreviousNext({ lesson }: { lesson: LessonEntry }) {
  const { previous, next } = previousAndNext(lesson);
  if (!previous && !next) return null;
  return (
    <nav className="previous-next" aria-label="Previous and next Lesson">
      {previous && <Step direction="previous" lesson={previous} />}
      {next && <Step direction="next" lesson={next} />}
    </nav>
  );
}

function Step({ direction, lesson }: { direction: "previous" | "next"; lesson: LessonEntry }) {
  return (
    <Link className="previous-next-link" data-direction={direction} href={lessonHref(lesson)} rel={direction === "previous" ? "prev" : "next"}>
      <span className="previous-next-label">{direction === "previous" ? "Previous" : "Next"} · {lessonPosition(lesson)}</span>
      <span className="previous-next-title">{lesson.title}</span>
    </Link>
  );
}
