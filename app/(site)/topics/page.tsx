import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { listTopics } from "@/lib/catalogue";
import { catalogueAvailability } from "@/lib/topic-menu";
import TopicList from "../../_topics/topic-list";

export const metadata: Metadata = {
  title: "Topics",
  description: `The five ${BRAND_NAME} Topics in order, from everyday numbers to building a diversified mix.`,
};

export default function TopicsIndex() {
  const topics = listTopics();
  return (
    <div className="page-shell page-content topics-index">
      <header className="page-intro">
        <h1>Topics</h1>
        <p className="prose">
          {BRAND_NAME} is one path through {topics.length} Topics. It starts with the numbers finance runs on and ends with how to spread money across investments. Take the Topics in order: each one uses what the one before it taught.
        </p>
        <p className="page-intro-meta">{catalogueAvailability()}</p>
      </header>
      <TopicList />
    </div>
  );
}
