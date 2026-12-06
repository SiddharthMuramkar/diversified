import Link from "next/link";
import type { Crumb } from "@/lib/topic-pages";

// The way back up: Topics › Topic › Lesson. Build the trail with
// topicsTrail, topicTrail or lessonTrail from lib/topic-pages. The last step
// is the page being viewed. The dividers are drawn in CSS, so a screen reader
// hears only the links.
export default function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumbs">
      <ol>
        {trail.map((crumb, index) => (
          <li key={crumb.href}>
            <Link href={crumb.href} aria-current={index === trail.length - 1 ? "page" : undefined}>{crumb.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
