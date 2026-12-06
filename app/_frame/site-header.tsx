import { topicMenuEntries } from "@/lib/topic-menu";
import BrandLink from "./brand-link";
import MobileMenu from "./mobile-menu";
import SiteNav from "./site-nav";
import ThemeToggle from "./theme-toggle";

// The sticky bar at the top of every page uses the shared Topic catalogue.
export default function SiteHeader() {
  const topics = topicMenuEntries();

  return (
    <header className="site-header">
      <div className="page-shell site-bar">
        <BrandLink />
        <SiteNav topics={topics} />
        <div className="site-actions">
          <ThemeToggle />
        </div>
        <MobileMenu topics={topics} />
      </div>
    </header>
  );
}
