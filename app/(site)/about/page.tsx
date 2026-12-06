import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { BRAND_NAME, NOT_ADVICE_NOTE } from "@/lib/brand";
import { findTopic, listTopics } from "@/lib/catalogue";
import { catalogueAvailability, lessonAvailability } from "@/lib/topic-menu";
import { lessonPosition } from "@/lib/topic-pages";
import { lessonGuideIntro, lessonGuideReview } from "@/lib/lesson-guide";
import { TOPICS_HREF, topicHref, lessonHref } from "@/lib/site-nav";
import LessonGuideFrame from "../../_topics/lesson-guide-frame";

export const metadata: Metadata = {
  title: "About",
  description: `Why ${BRAND_NAME} exists, how a Lesson works, the principles behind it, and which Lessons are available today.`,
};

// The About page. The copy is written here, apart from how a Lesson works,
// which the landing page tells in the same words (`lib/lesson-guide.ts`); everything about the Topics
// (their order, numbers, titles and Lesson statuses) is read from the Topic
// catalogue, so the roadmap changes when a Lesson's status does.
export default function AboutPage() {
  const topics = listTopics();
  const firstAvailable = topics.flatMap((topicEntry) => topicEntry.lessons).find((lesson) => lesson.status === "Available");
  const diversification = findTopic("diversification");
  const lastTopic = topics[topics.length - 1];
  // Every roadmap row draws its marks at one width, set by the longest Topic.
  const mostLessons = Math.max(...topics.map((topicEntry) => topicEntry.lessons.length));

  return (
    <article className="page-shell page-content about">
      <header className="about-header">
        <h1>About {BRAND_NAME}</h1>
        <p className="prose">
          {BRAND_NAME} teaches finance one step at a time, from reading a company’s accounts to seeing how a spread of
          investments lowers risk. You learn by moving the numbers yourself.
        </p>
      </header>

      <section className="about-section" aria-labelledby="about-why">
        <h2 id="about-why">Why {BRAND_NAME} exists</h2>
        <div className="about-body">
          <div className="prose about-prose">
            <p>
              Most people are never taught how money works. School covers very little of it. Then a first salary
              arrives, and with it a loan offer, an insurance form and a friend with a stock tip. Each one assumes
              you already know.
            </p>
            <p>
              The help on offer is mostly of two kinds. Textbooks are correct, but they are written for readers who
              already know the words. Tips tell you what to do and skip the reason.
            </p>
            <p>
              {BRAND_NAME} sits between the two. It starts with what a company owns, what it owes and what it earns.
              It adds one idea at a time and shows the reason behind every result.
            </p>
          </div>

          <h3>Why the path ends at diversification</h3>
          <div className="prose about-prose">
            <p>
              Diversification means spreading your money across things that do not all rise and fall together.
              Picture a shop that sells umbrellas and another that sells ice cream. Each has bad days, but rarely
              the same ones. Someone who owns a share of both is not ruined by any one kind of weather.
            </p>
            <p>
              That is the whole idea, and it is the rare one in finance that does not need a prediction. You do not
              have to guess which investment will win.
            </p>
            <p>
              It is easy to repeat and hard to trust. How much risk does spreading remove? When does it stop
              helping? To answer, you need what comes first: what a return is, how risk is measured, what a future
              payment is worth today, and how two investments move against each other.
            </p>
            {diversification ? (
              <p>
                So the Topics come in that order. The earlier ones build the pieces. Topic {diversification.number},{" "}
                <Link href={topicHref(diversification)}>{diversification.title}</Link>, puts them together: you
                watch the risk of a mix come out lower than the risk of its parts, and you work out the number
                yourself.
                {lastTopic && lastTopic.number > diversification.number ? (
                  <> The last Topic, {lastTopic.title}, then connects what you have learned to interest rates, central banks and the news.</>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-lesson">
        <h2 id="about-lesson">How a Lesson works</h2>
        <div className="about-body">
          <div className="prose about-prose">
            <p>{lessonGuideIntro}</p>
          </div>
          <LessonGuideFrame />
          <div className="prose about-prose">
            <p>{lessonGuideReview}</p>
          </div>
          {firstAvailable ? (
            <p>
              <Link className="button" href={lessonHref(firstAvailable)}>
                Open {lessonPosition(firstAvailable)}: {firstAvailable.title}
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-principles">
        <h2 id="about-principles">Principles</h2>
        <div className="about-body">
          <ul className="about-principles">
            <li>
              <h3>Original explanations</h3>
              <p className="prose">
                Every explanation is written for {BRAND_NAME}. Nothing is pasted in from somewhere else, and a
                Lesson never sends you to another site to finish the thought.
              </p>
            </li>
            <li>
              <h3>Every number computed and checkable</h3>
              <p className="prose">
                Each result is worked out from the inputs you can see, at full precision, and rounded only when it
                is shown. Units are always given and example values are labelled as examples. Redo any result with
                a calculator and you get the same answer.
              </p>
            </li>
            <li>
              <h3>Plain language</h3>
              <p className="prose">
                Short sentences and everyday words. When a finance term is needed, it is explained where it first
                appears. Money is shown in rupees, grouped the way it is written in India.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-roadmap">
        <h2 id="about-roadmap">Roadmap</h2>
        <div className="about-body">
          <div className="prose about-prose">
            <p>
              {BRAND_NAME} is not finished, and this page says so. The whole path is laid out below, and Lessons
              open one at a time. A Lesson is either Available, which means you can take it now, or In progress,
              which means it is announced and being built.
            </p>
          </div>
          {/* One card: the total as its header, then a row per Topic. A row
              reads number, title, count; its marks say the same as its count,
              so they are hidden from screen readers. */}
          <div className="about-roadmap">
            <p className="about-roadmap-total">{catalogueAvailability()}</p>
            <ol className="about-roadmap-list" style={{ "--roadmap-marks": mostLessons } as CSSProperties}>
              {topics.map((topicEntry) => (
                <li key={topicEntry.slug}>
                  <Link className="about-roadmap-link" href={topicHref(topicEntry)}>
                    <span className="about-roadmap-number">Topic {topicEntry.number}</span>{" "}
                    <span className="about-roadmap-title">{topicEntry.title}</span>{" "}
                    <span className="about-roadmap-meter" aria-hidden="true">
                      {topicEntry.lessons.map((lesson) => (
                        <span key={lesson.slug} data-status={lesson.status} />
                      ))}
                    </span>
                    <span className="about-roadmap-count">{lessonAvailability(topicEntry)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <p>
            <Link className="button primary" href={TOPICS_HREF}>Browse the Topics</Link>
          </p>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-not-advice">
        <h2 id="about-not-advice">What {BRAND_NAME} is not</h2>
        <div className="about-body">
          <p className="about-note">{NOT_ADVICE_NOTE}</p>
          <div className="prose about-prose">
            <p>
              The amounts and rates in the Lessons are examples chosen to teach an idea. They are not forecasts
              and they are not recommendations.
            </p>
            <p>
              {BRAND_NAME} does not know your income, your debts or your goals, so it cannot say what is right for
              you. For a decision about your own money, speak to a qualified financial adviser.
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
