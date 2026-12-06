"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TopicMenuEntry } from "@/lib/topic-menu";
import TopicRow from "./topic-row";
import { ABOUT_HREF, TOPICS_HREF, navCurrent } from "@/lib/site-nav";

const MENU_ID = "topics-menu";

// The links in the bar on wide screens: a Topics menu and About.
//
// The Topics menu is a disclosure: a button that shows and hides a list of
// links. Every link stays in the Tab order and there are no menu roles or
// arrow keys, because this is site navigation, not an application menu.
export default function SiteNav({ topics }: { topics: TopicMenuEntry[] }) {
  const pathname = usePathname();
  const item = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // "preview" is open because the pointer is over it; "pinned" is open
  // because the visitor asked. The path is kept so that arriving on another
  // page closes the menu: the bar is not re-rendered between pages.
  const [menu, setMenu] = useState<{ mode: "preview" | "pinned"; path: string } | null>(null);
  const mode = menu?.path === pathname ? menu.mode : null;
  const open = mode !== null;

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Hand focus back only if it was inside the menu, so it is never lost.
      if (item.current?.contains(document.activeElement)) trigger.current?.focus();
      setMenu(null);
    }

    function onPointerDown(event: PointerEvent) {
      if (!item.current?.contains(event.target as Node)) setMenu(null);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const close = () => setMenu(null);
  const inTopics = navCurrent(TOPICS_HREF, pathname) !== undefined;

  return (
    <nav className="site-nav" aria-label="Primary">
      <ul>
        <li
          ref={item}
          className="nav-topics"
          onPointerEnter={(event) => {
            if (event.pointerType === "touch" || !window.matchMedia("(hover: hover)").matches) return;
            setMenu((current) => current?.path === pathname ? current : { mode: "preview", path: pathname });
          }}
          onPointerLeave={() => setMenu((current) => current?.mode === "preview" ? null : current)}
          onBlur={(event) => {
            // Tabbing out of the menu closes it. A click elsewhere is
            // handled above; it has no next element to compare against.
            const next = event.relatedTarget;
            if (next instanceof Node && !event.currentTarget.contains(next)) close();
          }}
        >
          <button
            ref={trigger}
            className="nav-link"
            type="button"
            aria-expanded={open}
            aria-controls={MENU_ID}
            aria-current={inTopics ? "true" : undefined}
            onClick={() => setMenu(mode === "pinned" ? null : { mode: "pinned", path: pathname })}
          >
            Topics
            <svg className="nav-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
              <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="topics-menu" id={MENU_ID} hidden={!open}>
            <ul>
              {topics.map((entry) => (
                <li key={entry.href}>
                  <TopicRow entry={entry} current={navCurrent(entry.href, pathname)} onClick={close} />
                </li>
              ))}
            </ul>
            <Link className="topics-menu-all" href={TOPICS_HREF} aria-current={pathname === TOPICS_HREF ? "page" : undefined} onClick={close}>
              All Topics
            </Link>
          </div>
        </li>
        <li>
          <Link className="nav-link" href={ABOUT_HREF} aria-current={navCurrent(ABOUT_HREF, pathname)}>About</Link>
        </li>
      </ul>
    </nav>
  );
}
