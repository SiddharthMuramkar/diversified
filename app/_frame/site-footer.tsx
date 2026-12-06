import Link from "next/link";
import { BRAND_NAME, BRAND_TAGLINE, NOT_ADVICE_NOTE } from "@/lib/brand";
import { topicMenuEntries } from "@/lib/topic-menu";
import { ABOUT_HREF, TOPICS_HREF, HOME_HREF } from "@/lib/site-nav";
import BrandLink from "./brand-link";
import ThemeToggle from "./theme-toggle";

// Site navigation, the theme control, and the educational-use note.
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-shell site-footer-shell">
        <div className="site-footer-brand">
          <BrandLink />
          <p>{BRAND_TAGLINE}</p>
        </div>
        <nav className="site-footer-nav" aria-label="Footer">
          <div>
            <h2>Topics</h2>
            <ul className="site-footer-topics">
              {topicMenuEntries().map((entry) => (
                <li key={entry.href}><Link href={entry.href}>{entry.title}</Link></li>
              ))}
              <li><Link href={TOPICS_HREF}>All Topics</Link></li>
            </ul>
          </div>
          <div>
            <h2>{BRAND_NAME}</h2>
            <ul>
              <li><Link href={HOME_HREF}>Home</Link></li>
              <li><Link href={ABOUT_HREF}>About</Link></li>
            </ul>
          </div>
        </nav>
        <div className="site-footer-end">
          <p>{NOT_ADVICE_NOTE}</p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
