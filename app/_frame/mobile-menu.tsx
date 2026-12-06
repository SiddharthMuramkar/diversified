"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TopicMenuEntry } from "@/lib/topic-menu";
import type { TutorSignInEntry } from "@/lib/tutor-sign-in-link";
import { ABOUT_HREF, TOPICS_HREF, HOME_HREF, navCurrent } from "@/lib/site-nav";
import TopicRow from "./topic-row";
import ThemeToggle from "./theme-toggle";
import TutorSignInLink from "./tutor-sign-in-link";

const MENU_ID = "site-menu";
// Keep in step with the bar's breakpoint in globals.css.
const WIDE_BAR = "(min-width: 48em)";

// The whole bar on small screens, behind one "Menu" button.
//
// It is a native modal dialog. The browser keeps focus inside it, closes it
// on Escape or the back gesture, and returns focus to the "Menu" button, so
// none of that is written here.
export default function MobileMenu({ topics, tutorSignIn }: {
  topics: TopicMenuEntry[];
  tutorSignIn: TutorSignInEntry | null;
}) {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  // The bar is not re-rendered between pages, so the menu closes itself when
  // the page changes.
  useEffect(() => { dialog.current?.close(); }, [pathname]);

  // A modal that has been hidden by CSS would leave the page unusable, so
  // when the screen becomes wide enough for the full bar, close it properly.
  useEffect(() => {
    const wide = window.matchMedia(WIDE_BAR);
    const onChange = () => { if (wide.matches) dialog.current?.close(); };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        className="button menu-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={MENU_ID}
        // Browsers with invoker commands open the dialog from these two
        // attributes alone, before any script has loaded.
        {...{ command: "show-modal", commandfor: MENU_ID }}
        onClick={(event) => {
          // Safari does not focus a button when it is clicked. Focusing it
          // first means the dialog hands focus back to it when it closes.
          event.currentTarget.focus();
          if (dialog.current && !dialog.current.open) dialog.current.showModal();
        }}
      >
        Menu
      </button>
      <dialog ref={dialog} className="site-menu" id={MENU_ID} aria-labelledby="site-menu-title">
        <div className="page-shell site-menu-bar">
          <h2 id="site-menu-title">Menu</h2>
          <form method="dialog"><button className="button" type="submit">Close</button></form>
        </div>
        <nav className="page-shell site-menu-nav" aria-label="Primary">
          <ul>
            <li>
              <Link className="site-menu-link" href={HOME_HREF} aria-current={navCurrent(HOME_HREF, pathname)} onClick={close}>Home</Link>
            </li>
            {tutorSignIn && (
              <li><TutorSignInLink entry={tutorSignIn} className="site-menu-link" onClick={close} /></li>
            )}
            <li>
              <Link className="site-menu-link" href={TOPICS_HREF} aria-current={navCurrent(TOPICS_HREF, pathname)} onClick={close}>Topics</Link>
              <ul>
                {topics.map((entry) => (
                  <li key={entry.href}>
                    <TopicRow entry={entry} current={navCurrent(entry.href, pathname)} onClick={close} />
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <Link className="site-menu-link" href={ABOUT_HREF} aria-current={navCurrent(ABOUT_HREF, pathname)} onClick={close}>About</Link>
            </li>
          </ul>
        </nav>
        <div className="page-shell site-menu-actions">
          <ThemeToggle />
        </div>
      </dialog>
    </>
  );
}
