"use client";

import { useCallback, useEffect, useState, type CSSProperties, type RefObject, type ToggleEvent } from "react";

export function supportsAnchorPositioning(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

const MARGIN = 12;
const GAP = 8;

/**
 * A popover="auto" panel placed under its trigger. CSS anchor positioning
 * does the work where supported (see the `@supports (position-area: …)` rules
 * in globals.css); elsewhere this measures the trigger and places the panel
 * with fixed coordinates, flipping above when there is no room below.
 *
 * `align` is the trigger edge the panel lines up with: "start" for a menu
 * that opens rightwards, "end" for one at the right of the bar.
 */
export function useAnchoredPopover(
  trigger: RefObject<HTMLElement | null>,
  popover: RefObject<HTMLElement | null>,
  align: "start" | "end" = "start",
) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<CSSProperties | undefined>(undefined);

  const place = useCallback(() => {
    if (supportsAnchorPositioning()) {
      setStyle(undefined);
      return;
    }
    const triggerEl = trigger.current;
    const popoverEl = popover.current;
    if (!triggerEl || !popoverEl) return;
    const anchor = triggerEl.getBoundingClientRect();
    const panel = popoverEl.getBoundingClientRect();
    const preferred = align === "end" ? anchor.right - panel.width : anchor.left;
    const left = Math.max(MARGIN, Math.min(preferred, window.innerWidth - panel.width - MARGIN));
    const fitsBelow = anchor.bottom + GAP + panel.height <= window.innerHeight - MARGIN;
    const top = fitsBelow ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - panel.height - GAP);
    setStyle({ left: `${left}px`, top: `${top}px`, right: "auto", bottom: "auto" });
  }, [trigger, popover, align]);

  // Follow the trigger while open when the browser cannot anchor the panel.
  useEffect(() => {
    if (!open || supportsAnchorPositioning()) return;
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [open, place]);

  const onToggle = useCallback((event: ToggleEvent<HTMLElement>) => {
    const nextOpen = event.newState === "open";
    setOpen(nextOpen);
    if (nextOpen && !supportsAnchorPositioning()) requestAnimationFrame(place);
  }, [place]);

  const hide = useCallback(() => {
    const popoverEl = popover.current;
    if (!popoverEl?.matches(":popover-open")) return;
    try {
      popoverEl.hidePopover();
    } catch {
      // Not in the active document yet.
    }
  }, [popover]);

  return { open, style, onToggle, hide };
}
