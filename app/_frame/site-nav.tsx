"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { TopicMenuEntry } from "@/lib/topic-menu";
import TopicRow from "./topic-row";
import { ABOUT_HREF, TOPICS_HREF, navCurrent } from "@/lib/site-nav";

const MENU_ID = "topics-menu";

function supportsAnchorPositioning() {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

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
  const [open, setOpen] = useState(false);
  const [fallbackStyle, setFallbackStyle] = useState<CSSProperties | undefined>(undefined);

  const updateFallbackPosition = useCallback(() => {
    if (supportsAnchorPositioning()) {
      setFallbackStyle(undefined);
      return;
    }
    const triggerEl = trigger.current;
    const menuEl = menuRef.current;
    if (!triggerEl || !menuEl) return;
    const anchor = triggerEl.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();
    const margin = 12;
    const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - menuRect.width - margin));
    const fitsBelow = anchor.bottom + 8 + menuRect.height <= window.innerHeight - margin;
    const top = fitsBelow ? anchor.bottom + 8 : Math.max(margin, anchor.top - menuRect.height - 8);
    setFallbackStyle({ left: `${left}px`, top: `${top}px`, right: "auto", bottom: "auto" });
  }, []);

  const hideMenu = useCallback(() => {
    preview.current = false;
    const menuEl = menuRef.current;
    if (menuEl?.matches(":popover-open")) {
      try {
        menuEl.hidePopover();
      } catch {
        // Ignore where the element is not yet in the active document.
      }
    }
  }, []);

  // Close the popover whenever route navigation completes.
  useEffect(() => {
    hideMenu();
  }, [pathname, hideMenu]);

  // Reposition fallback coordinates on resize/scroll when Anchor Positioning is absent.
  useEffect(() => {
    if (!open || supportsAnchorPositioning()) return;
    updateFallbackPosition();
    window.addEventListener("resize", updateFallbackPosition);
    window.addEventListener("scroll", updateFallbackPosition, { passive: true });
    return () => {
      window.removeEventListener("resize", updateFallbackPosition);
      window.removeEventListener("scroll", updateFallbackPosition);
    };
  }, [open, updateFallbackPosition]);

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
            style={fallbackStyle}
            onToggle={(event) => {
              const nextOpen = event.newState === "open";
              if (!nextOpen) preview.current = false;
              setOpen(nextOpen);
              if (nextOpen && !supportsAnchorPositioning()) {
                requestAnimationFrame(updateFallbackPosition);
              }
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
