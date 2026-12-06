import type { Metadata } from "next";
import Link from "next/link";
import { topicMenuEntries } from "@/lib/topic-menu";
import TopicRow from "./_frame/topic-row";
import SitePage from "./_frame/site-page";
import { TOPICS_HREF, HOME_HREF } from "@/lib/site-nav";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SitePage>
      <div className="page-shell page-content not-found">
        <div className="not-found-intro">
          <p className="eyebrow">Error 404</p>
          <h1>We can’t find that page</h1>
          <p className="prose">The address may be mistyped, or the page may have moved. Nothing is lost: every Topic and Lesson is one step from here.</p>
          <div className="not-found-actions">
            <Link className="button primary" href={TOPICS_HREF}>Browse the Topics</Link>
            <Link className="button" href={HOME_HREF}>Go to the home page</Link>
          </div>
        </div>
        <section className="not-found-topics" aria-labelledby="not-found-topics-title">
          <h2 id="not-found-topics-title">Or go straight to a Topic</h2>
          <ul>
            {topicMenuEntries().map((entry) => (
              <li key={entry.href}>
                <TopicRow entry={entry} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </SitePage>
  );
}
