"use client";

import {
  useEffect, useRef, useState,
  type CSSProperties, type ReactNode, type Ref,
} from "react";

const MIN_TUTOR = 320;
const MIN_WORKSPACE = 352;
const WIDE_WORKSPACE = 560;
const DIVIDER_WIDTH = 13;
const DEFAULT_RATIO = 0.5;
const WIDTH_STEP = 36;
const SPLIT_KEY = "diversify-tutor-width-v2";
const LEGACY_SPLIT_KEY = "diversify-tutor-width";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function PaneIcon({ kind }: { kind: "tutor" | "workspace" }) {
  return kind === "tutor" ? (
    <svg className="pane-title-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M2.5 3.5h4.2a1.8 1.8 0 0 1 1.3.5v8.8a1.6 1.6 0 0 0-1.3-.5H2.5z" />
      <path d="M13.5 3.5H9.3A1.8 1.8 0 0 0 8 4v8.8a1.6 1.6 0 0 1 1.3-.5h4.2z" />
    </svg>
  ) : (
    <svg className="pane-title-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 12.5V8.5M8 12.5V4M13 12.5V6.5" />
    </svg>
  );
}

export default function SplitWorkspace({
  children,
  heading,
  phases,
  tutor,
  tutorScrollRef,
  wideToken = null,
  wideWidgetId,
  workspaceResetKey,
}: {
  children: ReactNode;
  heading: ReactNode;
  phases?: ReactNode;
  tutor: ReactNode;
  tutorScrollRef?: Ref<HTMLDivElement>;
  wideToken?: string | null;
  wideWidgetId?: string;
  workspaceResetKey?: string;
}) {
  const layout = useRef<HTMLDivElement>(null);
  const workspaceScroll = useRef<HTMLDivElement>(null);
  const scrollBeforeOpening = useRef<number | null>(null);
  const pointer = useRef<{ id: number; startX: number; startWidth: number; moved: boolean } | null>(null);
  const [layoutWidth, setLayoutWidth] = useState(0);
  const [preference, setPreference] = useState(DEFAULT_RATIO);
  const [manualToken, setManualToken] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const element = layout.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => setLayoutWidth(entry.contentRect.width));
    observer.observe(element);
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = Number(localStorage.getItem(SPLIT_KEY));
        if (saved > 0 && saved < 1) {
          setPreference(saved);
          return;
        }
        // The old default was 40/60 and used the full grid width.
        const legacy = Number(localStorage.getItem(LEGACY_SPLIT_KEY));
        const width = element.clientWidth;
        if (legacy > 0 && legacy < 1 && legacy !== 0.4 && width > DIVIDER_WIDTH) {
          setPreference(clamp(legacy * width / (width - DIVIDER_WIDTH), 0, 1));
        }
      } catch {
        // Continue with the default width where storage is unavailable.
      }
    });

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const pane = workspaceScroll.current;
    if (!pane) return;
    if (!wideToken) {
      if (scrollBeforeOpening.current !== null) pane.scrollTop = scrollBeforeOpening.current;
      scrollBeforeOpening.current = null;
      return;
    }
    if (getComputedStyle(pane).overflowY !== "auto") return;
    const widget = wideWidgetId ? document.getElementById(wideWidgetId) : null;
    if (!widget || !pane.contains(widget)) return;
    scrollBeforeOpening.current ??= pane.scrollTop;
    const paneBounds = pane.getBoundingClientRect();
    const widgetBounds = widget.getBoundingClientRect();
    if (widgetBounds.top < paneBounds.top || widgetBounds.bottom > paneBounds.bottom) {
      pane.scrollTop += widgetBounds.top - paneBounds.top;
    }
  }, [wideToken, wideWidgetId]);

  useEffect(() => {
    if (workspaceResetKey !== undefined && workspaceScroll.current) workspaceScroll.current.scrollTop = 0;
  }, [workspaceResetKey]);

  const paneWidth = layoutWidth - DIVIDER_WIDTH;
  const maxTutor = Math.max(MIN_TUTOR, paneWidth - MIN_WORKSPACE);
  const autoWide = wideToken !== null && wideToken !== manualToken;
  const preferredTutor = paneWidth * preference;
  const tutorWidth = clamp(
    autoWide ? Math.min(preferredTutor, paneWidth - WIDE_WORKSPACE) : preferredTutor,
    MIN_TUTOR,
    maxTutor,
  );
  const sizeStyle = layoutWidth ? { "--tutor-width": `${tutorWidth}px` } as CSSProperties : undefined;

  function setSplit(ratio: number, persist: boolean) {
    setManualToken(wideToken);
    setPreference(ratio);
    if (!persist) return;
    try {
      localStorage.setItem(SPLIT_KEY, String(ratio));
    } catch {
      // The split can still be changed for this visit.
    }
  }

  function moveSplit(width: number, persist: boolean) {
    if (paneWidth < MIN_TUTOR + MIN_WORKSPACE) return;
    setSplit(clamp(width, MIN_TUTOR, maxTutor) / paneWidth, persist);
  }

  return (
    <>
      <header className="lesson-rail">
        <div className="lesson-rail-title">{heading}</div>
      </header>
      <div className="lesson-frame">
        <div ref={layout} className="lesson-layout" style={sizeStyle}>
          <section className="lesson-pane" id="tutor-pane" aria-labelledby="tutor-pane-title">
            <header className="lesson-panel-header">
              <div className="pane-title-group">
                <PaneIcon kind="tutor" />
                <h2 id="tutor-pane-title">Tutor</h2>
              </div>
              <a className="lesson-workspace-jump" href="#lesson-workspace">Jump to Workspace ↓</a>
            </header>
            <div className="tutor-scroll pane-scroll" ref={tutorScrollRef} tabIndex={0} role="region" aria-label="Written Lesson">
              {phases && <div className="lesson-phase-bar">{phases}</div>}
              {tutor}
            </div>
          </section>
          <div
            className="splitter"
            data-dragging={dragging || undefined}
            role="separator"
            tabIndex={0}
            aria-label="Tutor pane width"
            aria-controls="tutor-pane"
            aria-orientation="vertical"
            aria-valuemin={MIN_TUTOR}
            aria-valuemax={Math.round(maxTutor)}
            aria-valuenow={Math.round(tutorWidth)}
            aria-valuetext={`${Math.round(tutorWidth)} pixels`}
            onPointerDown={(event) => {
              if (event.button !== 0 || pointer.current) return;
              pointer.current = { id: event.pointerId, startX: event.clientX, startWidth: tutorWidth, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging(true);
            }}
            onPointerMove={(event) => {
              const start = pointer.current;
              if (start?.id !== event.pointerId) return;
              const delta = event.clientX - start.startX;
              start.moved ||= delta !== 0;
              if (start.moved) moveSplit(start.startWidth + delta, false);
            }}
            onPointerUp={(event) => {
              const start = pointer.current;
              if (start?.id !== event.pointerId) return;
              const delta = event.clientX - start.startX;
              if (start.moved || delta !== 0) moveSplit(start.startWidth + delta, true);
            }}
            onLostPointerCapture={(event) => {
              if (pointer.current?.id !== event.pointerId) return;
              pointer.current = null;
              setDragging(false);
            }}
            onDoubleClick={() => setSplit(DEFAULT_RATIO, true)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                setSplit(DEFAULT_RATIO, true);
                return;
              }
              const targets: Record<string, number> = {
                ArrowLeft: tutorWidth - WIDTH_STEP,
                ArrowRight: tutorWidth + WIDTH_STEP,
                Home: MIN_TUTOR,
                End: maxTutor,
              };
              const target = targets[event.key];
              if (target === undefined) return;
              event.preventDefault();
              moveSplit(target, true);
            }}
          >
            <span className="splitter-grip" aria-hidden="true" />
          </div>
          <section className="workspace" id="lesson-workspace" tabIndex={-1} aria-labelledby="workspace-title">
            <header className="workspace-header">
              <div className="pane-title-group">
                <PaneIcon kind="workspace" />
                <h2 id="workspace-title">Workspace</h2>
              </div>
              <button className="button quiet split-reset" type="button" onClick={() => setSplit(DEFAULT_RATIO, true)}>Reset split</button>
            </header>
            <div className="workspace-scroll pane-scroll" ref={workspaceScroll}>
              {children}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
