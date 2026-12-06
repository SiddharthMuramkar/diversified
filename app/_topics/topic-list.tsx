import Link from "next/link";
import { listTopics } from "@/lib/catalogue";
import { lessonAvailability } from "@/lib/topic-menu";
import { topicHref } from "@/lib/site-nav";

// The five Topics in order: number, title, description and how many Lessons
// are Available. The whole card leads to the Topic. `headingLevel` is the
// heading each Topic title gets, so the list fits under an h1 (the Topics
// index) or under an h2 (a section of a longer page). Reads the Topic
// catalogue, so render it on the server.
export default function TopicList({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <ol className="topic-list">
      {listTopics().map((topicEntry) => (
        <li key={topicEntry.slug}>
          <article className="topic-card">
            <p className="eyebrow">Topic {topicEntry.number}</p>
            <Heading>
              <Link className="topic-card-link" href={topicHref(topicEntry)}>{topicEntry.title}</Link>
            </Heading>
            <p className="topic-card-description">{topicEntry.description}</p>
            <p className="topic-card-meta">{lessonAvailability(topicEntry)}</p>
          </article>
        </li>
      ))}
    </ol>
  );
}
