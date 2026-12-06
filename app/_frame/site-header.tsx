import { topicMenuEntries } from "@/lib/topic-menu";
import { PILOT_LESSON_PATHS } from "@/lib/pilot-lesson-path";
import { configuredWorkosCallback } from "@/lib/workos-tutor-config";
import BrandLink from "./brand-link";
import MobileMenu from "./mobile-menu";
import SiteNav from "./site-nav";
import ThemeToggle from "./theme-toggle";
import TutorSignInLink from "./tutor-sign-in-link";

// The sticky bar at the top of every page uses the shared Topic catalogue.
export default function SiteHeader() {
  const topics = topicMenuEntries();
  const callback = configuredWorkosCallback();
  const tutorSignIn = callback ? { origin: callback.origin, pilotLessonPaths: PILOT_LESSON_PATHS } : null;

  return (
    <header className="site-header">
      <div className="page-shell site-bar">
        <BrandLink />
        <SiteNav topics={topics} />
        <div className="site-actions">
          {tutorSignIn && <TutorSignInLink entry={tutorSignIn} className="button" />}
          <ThemeToggle />
        </div>
        <MobileMenu topics={topics} tutorSignIn={tutorSignIn} />
      </div>
    </header>
  );
}
