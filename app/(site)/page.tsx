import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME, BRAND_TAGLINE, BRAND_TAGLINE_SENTENCES } from "@/lib/brand";
import { landingCalls } from "@/lib/landing";
import { lessonGuideIntro, lessonGuideReview } from "@/lib/lesson-guide";
import { ABOUT_HREF } from "@/lib/site-nav";
import LessonGuideFrame from "../_topics/lesson-guide-frame";
import TopicList from "../_topics/topic-list";
import LandingWidgets from "../_landing/landing-widgets";

// Use the root layout's default title, the product name alone.
export const metadata: Metadata = {
  description: `${BRAND_TAGLINE} Five Topics take you from reading a company’s accounts to spreading your investments, and you learn by moving the numbers yourself.`,
};

// The landing page. The copy is written here, apart from how a Lesson works,
// which the About page tells in the same words (`lib/lesson-guide.ts`). Which Topic comes first, which
// Lesson can be taken now, the five Topics and their counts all come from
// the Topic catalogue.
export default function LandingPage() {
  const { firstTopic, availableLesson, total } = landingCalls();

  return (
    <div className="landing">
      <div className="landing-hero-band">
        <div className="page-shell">
          <header className="landing-hero">
            <div className="landing-hero-main">
              <p className="landing-eyebrow">{total}</p>
              <h1 className="landing-title">
                <span className="landing-name">{BRAND_NAME}</span>{" "}
                <span className="landing-tagline">
                  {/* Each sentence starts its own line. */}
                  {BRAND_TAGLINE_SENTENCES.map((sentence) => <span key={sentence}>{sentence} </span>)}
                </span>
              </h1>
            </div>
            <div className="landing-hero-side">
              <p className="prose landing-lede">
                You learn by moving the numbers yourself. Change a rate, a number of years or a mix of investments, and
                the answer changes in front of you.
              </p>
              <p className="landing-actions">
                <Link className="button primary" href={firstTopic.href}>Start with Topic {firstTopic.number}</Link>
                {availableLesson ? <Link className="button" href={availableLesson.href}>Take a Lesson now</Link> : null}
              </p>
              {/* Next.js links, not plain anchors: a plain anchor adds a history
                  entry Next.js does not know, and the back button then changes the
                  address without bringing this page back. */}
              <nav className="landing-jump" aria-label="On this page">
                <ul>
                  <li><Link href="#widgets">Try the Widgets</Link></li>
                  <li><Link href="#topics">See the Topics</Link></li>
                  <li><Link href="#how-a-lesson-works">How a Lesson works</Link></li>
                </ul>
              </nav>
            </div>
          </header>
        </div>
      </div>

      <div className="page-shell">

      <section className="landing-section" aria-labelledby="widgets">
        <div className="landing-section-head">
          <h2 id="widgets">Move a number and see what changes</h2>
          <p className="prose">
            A Widget is a small working model of one idea. Try these four, each with one number to watch.
          </p>
        </div>
        <LandingWidgets />
      </section>

      <section className="landing-section split" aria-labelledby="topics">
        <div className="landing-section-head">
          <h2 id="topics">One path, from company accounts to a portfolio</h2>
          <div className="landing-section-lede">
            <p className="prose">
              The Topics come in order. The first ones cover the numbers that finance runs on. The later ones use
              them to explain what things are worth, and how spreading your money lowers risk.
            </p>
            <p className="landing-total">{total}</p>
          </div>
        </div>
        <TopicList headingLevel={3} />
      </section>

      <section className="landing-section split" aria-labelledby="how-a-lesson-works">
        <div className="landing-section-head">
          <h2 id="how-a-lesson-works">How a Lesson works</h2>
          <p className="prose">{lessonGuideIntro}</p>
        </div>
        <div className="landing-lesson">
          <LessonGuideFrame />
          <p className="prose">{lessonGuideReview}</p>
          {availableLesson ? (
            <p>
              <Link className="button" href={availableLesson.href}>
                Open {availableLesson.position}: {availableLesson.title}
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      <section className="landing-closing" aria-labelledby="start">
        <h2 id="start">Start with what a company’s accounts tell you</h2>
        <p className="prose">
          Topic {firstTopic.number}, {firstTopic.title}, assumes nothing. Each Topic after it uses what the one
          before it taught, until the last idea, diversification, is one you can work out yourself.
        </p>
        <p className="landing-actions">
          <Link className="button primary" href={firstTopic.href}>Start with Topic {firstTopic.number}</Link>
          <Link className="button" href={ABOUT_HREF}>Read about {BRAND_NAME}</Link>
        </p>
      </section>
      </div>
    </div>
  );
}
