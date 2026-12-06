import Link from "next/link";
import type { TopicMenuEntry } from "@/lib/topic-menu";
import type { NavCurrent } from "@/lib/site-nav";

// One Topic as a row to follow: its title over "Topic N · N of M Lessons
// available". The Topics menu, the small-screen menu and the not-found page
// all list the Topics with it.
export default function TopicRow({ entry, current, onClick }: { entry: TopicMenuEntry; current?: NavCurrent; onClick?: () => void }) {
  return (
    <Link className="topic-link" href={entry.href} aria-current={current} onClick={onClick}>
      <span className="topic-link-title">{entry.title}</span>
      <span className="topic-link-meta">Topic {entry.number} · {entry.availability}</span>
    </Link>
  );
}
