"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import type { TopicMenuEntry } from "@/lib/topic-menu";
import TopicRow from "./topic-row";
import { ABOUT_HREF, TOPICS_HREF, navCurrent } from "@/lib/site-nav";
import { useAnchoredPopover } from "./use-anchored-popover";

const MENU_ID = "topics-menu";

// The links in the bar on wide screens: a Topics menu and About.
//
// The Topics menu uses native popover="auto" as a disclosure: every link stays
// in the Tab order and there are no menu roles or arrow keys, because this is
// site navigation, not an application menu.
export default function SiteNav({ topics }: { topics: TopicMenuEntry[] }) {
  const pathname = usePathname();
  const item = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const preview = useRef(false);
  const { open, style, onToggle, hide } = useAnchoredPopover(trigger, menuRef);

  const hideMenu = useCallback(() => {
    preview.current = false;
    hide();
  }, [hide]);

  // Close the popover whenever route navigation completes.
  useEffect(() => {
    hideMenu();
  }, [pathname, hideMenu]);

  const inTopics = navCurrent(TOPICS_HREF, pathname) !== undefined;

  return (
    <nav className="site-nav" aria-label="Primary">
      <ul>
        <li
          ref={item}
          className="nav-topics"
          onPointerEnter={(event) => {
            if (event.pointerType === "touch" || !window.matchMedia("(hover: hover)").matches) return;
            const menuEl = menuRef.current;
            if (!menuEl || menuEl.matches(":popover-open")) return;
            preview.current = true;
            try {
              (menuEl as HTMLDivElement & { showPopover: (options?: { source?: HTMLElement }) => void })
                .showPopover({ source: trigger.current ?? undefined });
            } catch {
              menuEl.showPopover();
            }
          }}
          onPointerLeave={() => {
            if (preview.current) hideMenu();
          }}
          onBlur={(event) => {
            const next = event.relatedTarget;
            if (next instanceof Node && !event.currentTarget.contains(next)) hideMenu();
          }}
        >
          <button
            ref={trigger}
            className="nav-link nav-topics-trigger"
            type="button"
            popoverTarget={MENU_ID}
            popoverTargetAction="toggle"
            aria-expanded={open}
            aria-controls={MENU_ID}
            aria-current={inTopics ? "true" : undefined}
            onClick={(event) => {
              // Clicking while open only for hover-preview pins it rather than hiding it immediately.
              if (preview.current && menuRef.current?.matches(":popover-open")) {
                event.preventDefault();
                preview.current = false;
              }
            }}
          >
            Topics
            <svg className="nav-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
              <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div
            ref={menuRef}
            className="topics-menu"
            id={MENU_ID}
            popover="auto"
            style={style}
            onToggle={(event) => {
              if (event.newState !== "open") preview.current = false;
              onToggle(event);
            }}
          >
            <ul>
              {topics.map((entry) => (
                <li key={entry.href}>
                  <TopicRow entry={entry} current={navCurrent(entry.href, pathname)} onClick={hideMenu} />
                </li>
              ))}
            </ul>
            <Link className="topics-menu-all" href={TOPICS_HREF} aria-current={pathname === TOPICS_HREF ? "page" : undefined} onClick={hideMenu}>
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
