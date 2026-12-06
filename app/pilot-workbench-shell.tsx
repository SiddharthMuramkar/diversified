"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./pilot-workbench.module.css";

export type PilotStorageStatus = "loading" | "local" | "memory-only";

const storageMessage: Record<PilotStorageStatus, string> = {
  loading: "Checking saved assessment progress…",
  local: "Assessment progress stays in this browser.",
  "memory-only": "Assessment progress is temporary while browser storage is unavailable.",
};

/** Manage versioned browser-local assessment progress with safe memory fallback. */
export function usePilotAssessmentProgress<Progress>({
  storageKey,
  initialProgress,
  parseProgress,
}: {
  storageKey: string;
  initialProgress: () => Progress;
  parseProgress: (input: unknown) => Progress | null;
}) {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [storageStatus, setStorageStatus] = useState<PilotStorageStatus>("loading");
  const progressRef = useRef(progress);
  const parseRef = useRef(parseProgress);

  useEffect(() => {
    parseRef.current = parseProgress;
  }, [parseProgress]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let raw: string | null;
      try {
        raw = localStorage.getItem(storageKey);
      } catch {
        setStorageStatus("memory-only");
        return;
      }
      if (raw !== null) {
        try {
          const restored = parseRef.current(JSON.parse(raw));
          if (restored) {
            progressRef.current = restored;
            setProgress(restored);
          }
        } catch {
          // Malformed JSON leaves progress at its initial state without disabling storage.
        }
      }
      setStorageStatus("local");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [storageKey]);

  function commitProgress(next: Progress) {
    progressRef.current = next;
    setProgress(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageStatus("local");
    } catch {
      setStorageStatus("memory-only");
    }
  }

  return {
    progress,
    progressRef,
    storageStatus,
    ready: storageStatus !== "loading",
    commitProgress,
  };
}

function PaneIcon({ kind }: { kind: "tutor" | "widget" | "pin" }) {
  return (
    <svg className={styles.paneIcon} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      {kind === "tutor" && (
        <>
          <path d="M2.5 3.5h11v7H7l-3 2v-2H2.5z" stroke="currentColor" strokeLinejoin="round" />
          <path d="M5.5 7h5" stroke="currentColor" strokeLinecap="round" />
        </>
      )}
      {kind === "widget" && (
        <>
          <rect x="2.25" y="2.5" width="11.5" height="11" rx="1.5" stroke="currentColor" />
          <path d="M2.5 6h11M6 6v7" stroke="currentColor" />
        </>
      )}
      {kind === "pin" && (
        <path d="M3 4.5h10v7H3zM5.5 7.25h5m-5 2h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** Shared Always-visible three-pane shell for pilot Lessons. */
export default function PilotWorkbenchShell({
  heading,
  tutorAccess,
  tutorReading,
  assessment,
  storageStatus,
  widgetAriaLabel,
  widget,
  emptyPinTitle,
  emptyPinHint,
}: {
  heading: ReactNode;
  tutorAccess?: ReactNode;
  tutorReading: ReactNode;
  assessment: ReactNode;
  storageStatus: PilotStorageStatus;
  widgetAriaLabel: string;
  widget: ReactNode;
  emptyPinTitle: string;
  emptyPinHint: string;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.lessonRail}>{heading}</header>

      <div className={styles.workbench}>
        <section className={styles.pane} id="tutor-pane" tabIndex={-1} aria-labelledby="tutor-pane-title">
          <header className={styles.paneHead}>
            <div className={styles.paneName}>
              <PaneIcon kind="tutor" />
              <h2 id="tutor-pane-title">Tutor</h2>
            </div>
            <a className={styles.jumpLink} href="#widget-pane-title">
              Jump to Widget ↓
            </a>
          </header>

          <div
            className={styles.paneScroll}
            role="region"
            aria-label="Lesson reading and Final assessment"
            tabIndex={0}
          >
            {tutorAccess}

            <div className={styles.tutorStream}>
              {tutorReading}
              {assessment}
              <p className={styles.metaLine} role={storageStatus === "memory-only" ? "status" : undefined}>
                {storageMessage[storageStatus]}
              </p>
            </div>
          </div>

          <div className={styles.composerRail}>
            <span className={styles.promptMarker} aria-hidden="true">›</span>
            <span>Public reading and assessment work without signing in. Live Tutor turns arrive in a later update.</span>
          </div>
        </section>

        <div className={styles.rightColumn}>
          <section className={styles.pane} id="widget-pane" aria-labelledby="widget-pane-title">
            <header className={styles.paneHead}>
              <div className={styles.paneName}>
                <PaneIcon kind="widget" />
                <h2 id="widget-pane-title" tabIndex={-1}>Widget</h2>
              </div>
              <a className={styles.jumpLink} href="#tutor-pane">
                Back to Tutor ↑
              </a>
            </header>
            <div className={styles.paneScroll} role="region" aria-label={widgetAriaLabel} tabIndex={0}>
              {widget}
            </div>
          </section>

          <section className={styles.pane} id="pinned-pane" aria-labelledby="pinned-pane-title">
            <header className={styles.paneHead}>
              <div className={styles.paneName}>
                <PaneIcon kind="pin" />
                <h2 id="pinned-pane-title" tabIndex={-1}>Pinned comparison</h2>
              </div>
              <a className={styles.jumpLink} href="#tutor-pane">
                Back to Tutor ↑
              </a>
            </header>
            <div className={styles.paneScroll} role="region" aria-label="Pinned comparison" tabIndex={0}>
              <div className={styles.emptyPin}>
                <div className={styles.widgetIntro}>
                  <h3>{emptyPinTitle}</h3>
                  <span className={styles.stateTag} data-state="pinned">Empty frame</span>
                </div>
                <p className={styles.metaLine}>{emptyPinHint}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
