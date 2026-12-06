import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findTopic } from "@/lib/catalogue";
import { lessonAvailability } from "@/lib/topic-menu";
import { topicTrail } from "@/lib/topic-pages";
import { lessonHref } from "@/lib/site-nav";
import Breadcrumbs from "../../../_topics/breadcrumbs";
import LessonMinutes from "../../../_topics/lesson-minutes";
import LessonStatusTag from "../../../_topics/lesson-status-tag";

type Props = PageProps<"/topics/[topicSlug]">;

// An address that names no Topic gets the not-found page, with its own title.
async function topicFor(params: Props["params"]) {
  const { topicSlug } = await params;
  return findTopic(topicSlug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topicEntry = await topicFor(params);
  return { title: topicEntry.title, description: topicEntry.description };
}

export default async function TopicPage({ params }: Props) {
  const topicEntry = await topicFor(params);
  return (
    <div className="page-shell page-content topic-page">
      <Breadcrumbs trail={topicTrail(topicEntry)} />
      <header className="page-intro">
        <p className="eyebrow">Topic {topicEntry.number}</p>
        <h1>{topicEntry.title}</h1>
        <p className="prose">{topicEntry.description}</p>
      </header>
      <div className="topic-page-body">
        <section className="outcomes" aria-labelledby="topic-outcomes-title">
          <h2 id="topic-outcomes-title">What you’ll be able to do</h2>
          <ul className="check-list">
            {topicEntry.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}
          </ul>
        </section>
        <section aria-labelledby="topic-lessons-title">
          <div className="section-heading">
            <h2 id="topic-lessons-title">Lessons</h2>
            <p className="page-intro-meta">{lessonAvailability(topicEntry)}</p>
          </div>
          <ol className="lesson-list">
            {topicEntry.lessons.map((lesson) => (
              <li key={lesson.id} className="lesson-row">
                <span className="lesson-row-number">Lesson {lesson.number}</span>
                <h3 className="lesson-row-title"><Link className="lesson-row-link" href={lessonHref(lesson)}>{lesson.title}</Link></h3>
                <div className="lesson-row-meta">
                  <LessonMinutes minutes={lesson.minutes} />
                  <LessonStatusTag status={lesson.status} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
