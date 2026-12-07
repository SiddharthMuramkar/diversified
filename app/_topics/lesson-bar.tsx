import Link from "next/link";
import type { LessonEntry } from "@/lib/catalogue";
import { lessonTrail } from "@/lib/topic-pages";
import { LessonBarActionsSlot } from "./lesson-bar-actions";
import LessonPosition from "./lesson-position";

type LessonBarLesson = Pick<
  LessonEntry,
  "topicSlug" | "topicTitle" | "slug" | "title" | "topicNumber" | "number" | "status" | "minutes"
>;

// The one row at the top of every Lesson page: the breadcrumb trail, ending in
// the Lesson title as the page's only h1, then a quiet tag with the Lesson's
// position, minutes and status. The title is the trail's current page, so it
// is shown once. Styles: "Lesson bar" in app/globals.css.
export default function LessonBar({ lesson }: { lesson: LessonBarLesson }) {
  const trail = lessonTrail(lesson);
  const ancestors = trail.slice(0, -1);
  const current = trail[trail.length - 1];

  return (
    <header className="lesson-bar">
      <div className="lesson-bar-row">
        <nav className="lesson-bar-trail" aria-label="Breadcrumbs">
          <ol>
            {ancestors.map((crumb) => (
              <li key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link></li>
            ))}
            <li><h1 id="lesson-title"><Link href={current.href} aria-current="page">{current.label}</Link></h1></li>
          </ol>
        </nav>
        <LessonPosition lesson={lesson} />
        <LessonBarActionsSlot />
      </div>
    </header>
  );
}
