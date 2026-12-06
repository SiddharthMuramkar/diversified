"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export default function PreviewHeader({
  toggleTheme, context, children,
}: {
  toggleTheme: () => void;
  context: ReactNode;
  children: (options: { dismiss: () => void }) => ReactNode;
}) {
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  function dismiss() {
    const content = panel.current;
    if (!content) return;
    if (typeof content.hidePopover === "function") {
      content.hidePopover();
    } else {
      content.hidden = true;
      trigger.current?.setAttribute("aria-expanded", "false");
    }
    trigger.current?.focus();
  }

  // On browsers without Popover, retain the same keyboard-accessible overlay.
  useEffect(() => {
    const control = trigger.current;
    const content = panel.current;
    if (!control || !content || typeof content.showPopover === "function") return;
    content.hidden = true;
    content.dataset.fallback = "";
    control.setAttribute("aria-controls", panelId);
    control.setAttribute("aria-expanded", "false");
    function close(restoreFocus: boolean) {
      if (content && control) {
        content.hidden = true;
        control.setAttribute("aria-expanded", "false");
        if (restoreFocus) control.focus();
      }
    }
    function toggle() {
      if (!content || !control) return;
      if (!content.hidden) return close(true);
      content.hidden = false;
      control.setAttribute("aria-expanded", "true");
      content.querySelector("button")?.focus();
    }
    function onKey(event: KeyboardEvent) {
      if (!content?.hidden && event.key === "Escape") close(true);
    }
    function onPointer(event: PointerEvent) {
      if (event.target instanceof Node && !control?.contains(event.target) && !content?.contains(event.target)) close(false);
    }
    control.addEventListener("click", toggle);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      control.removeEventListener("click", toggle);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [panelId]);

  return (
    <header className="pw-site-header">
      <div className="pw-identity">
        <div className="pw-brand">
          <svg aria-hidden="true" viewBox="0 0 20 20" width="19" height="19" fill="none"><path d="M3 15h14M5 11v2m5-5v5m5-9v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <span>Diversify</span>
        </div>
        <div className="pw-context">{context}</div>
      </div>
      <div className="pw-header-actions">
          <button className="button quiet pw-preview-trigger" type="button" aria-label="Preview options" popoverTarget={panelId} ref={trigger}>
            Preview<span className="pw-trigger-suffix" aria-hidden="true"> options</span>
          </button>
          <section id={panelId} ref={panel} popover="auto" className="pw-preview-panel" aria-label="Preview options" onBlur={(event) => {
            const content = event.currentTarget;
            const next = event.relatedTarget;
            if (!next || content.contains(next) || next === trigger.current) return;
            // Don't cover focused Lesson controls after Tab leaves the popover.
            queueMicrotask(() => {
              if (content.contains(document.activeElement)) return;
              if (typeof content.hidePopover === "function") {
                if (content.matches(":popover-open")) content.hidePopover();
              } else {
                content.hidden = true;
                trigger.current?.setAttribute("aria-expanded", "false");
              }
            });
          }}>
            <div className="pw-option-heading">
              <h2>Preview options</h2>
              <button type="button" className="button quiet" onClick={dismiss}>Done</button>
            </div>
            {children({ dismiss })}
          </section>
          <button className="button pw-theme-toggle" type="button" onClick={toggleTheme}>
            <span className="pw-theme-to-light">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
              </svg>
              <span className="visually-hidden">Switch to light theme</span>
            </span>
            <span className="pw-theme-to-dark">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M20.8 14.5A9 9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z" />
              </svg>
              <span className="visually-hidden">Switch to dark theme</span>
            </span>
          </button>
      </div>
    </header>
  );
}
