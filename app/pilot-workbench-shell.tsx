"use client";

import {
  Component,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  HEIGHT_SPLIT_MIN_REM,
  SPLIT_TRACK_REM,
  WIDTH_SPLIT_MIN_REM,
  applySplitKey,
  clampSplitPx,
  splitBounds,
  splitPercent,
  type SplitOrientation,
} from "@/lib/pilot/workbench";
import styles from "./pilot-workbench.module.css";

class WidgetRenderBoundary extends Component<{children:ReactNode;onFailure?:()=>void;onRendered?:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidMount(){if(!this.state.failed) this.props.onRendered?.();}
  componentDidCatch(){this.props.onFailure?.();}
  render(){
    if(!this.state.failed) return this.props.children;
    return <div role="status" className={styles.widgetActions}>
      <p>Widget display failed. Your Lesson, draft and pinned comparison are unchanged.</p>
      <button type="button" className={styles.toggleButton} onClick={()=>this.setState({failed:false})}>Retry Widget display</button>
    </div>;
  }
}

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

type SplitMeasure = { availablePx: number; minFirstPx: number; minSecondPx: number };

function WorkbenchDivider({
  orientation,
  measure,
  positionPx,
  onPositionPx,
  onReset,
  labelledBy,
  controls,
  firstLabel,
  secondLabel,
  helpId,
}: {
  orientation: SplitOrientation;
  measure: SplitMeasure;
  positionPx: number;
  onPositionPx: (px: number) => void;
  onReset: () => void;
  labelledBy: string;
  controls: string;
  firstLabel: string;
  secondLabel: string;
  helpId: string;
}) {
  const drag = useRef<{ id: number; start: number; position: number } | null>(null);
  const { availablePx, minFirstPx, minSecondPx } = measure;
  const bounds = splitBounds(availablePx, minFirstPx, minSecondPx);
  const percent = (value: number, fallback: number) =>
    availablePx ? splitPercent(value, availablePx) : fallback;
  const currentPercent = percent(positionPx, 50);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "";
    drag.current = {
      id: event.pointerId,
      start: orientation === "vertical" ? event.clientX : event.clientY,
      position: positionPx,
    };
  }

  return (
    <>
      <div
        className={styles.splitter}
        data-orientation={orientation}
        role="separator"
        tabIndex={0}
        aria-orientation={orientation}
        aria-labelledby={labelledBy}
        aria-controls={controls}
        aria-valuemin={percent(bounds.minPx, 0)}
        aria-valuemax={percent(bounds.maxPx, 100)}
        aria-valuenow={currentPercent}
        aria-valuetext={`${currentPercent}% ${firstLabel}, ${100 - currentPercent}% ${secondLabel}`}
        aria-describedby={helpId}
        title="Resize panes · Double-click to reset to 50:50"
        onKeyDown={(event) => {
          const next = applySplitKey(
            positionPx,
            event.key,
            orientation,
            availablePx,
            minFirstPx,
            minSecondPx,
          );
          if (next === null) return;
          event.preventDefault();
          onPositionPx(next);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={(event) => {
          if (drag.current?.id !== event.pointerId) return;
          const current = orientation === "vertical" ? event.clientX : event.clientY;
          onPositionPx(
            clampSplitPx(
              drag.current.position + current - drag.current.start,
              availablePx,
              minFirstPx,
              minSecondPx,
            ),
          );
        }}
        onLostPointerCapture={(event) => {
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
        }}
        onDoubleClick={onReset}
      >
        <span aria-hidden="true" />
        <span id={helpId} className={styles.visuallyHidden}>
          {orientation === "vertical"
            ? "Left and Right arrows resize the panes by 36 pixels. Home and End move to the limits. Enter resets the split to 50:50."
            : "Up and Down arrows resize the panes by 36 pixels. Home and End move to the limits. Enter resets the split to 50:50."}
        </span>
      </div>
    </>
  );
}

/** Shared empty/pinned comparison frame: fixed snapshot, signed comparison, explicit removal. */
export function PilotPinnedComparison({
  emptyTitle,
  emptyHint,
  hasPin,
  comparison,
  onRemove,
  children,
}: {
  emptyTitle: string;
  emptyHint: string;
  hasPin: boolean;
  comparison?: { direction: string; summary: string; deltaLabel?: string } | null;
  onRemove: () => void;
  children: ReactNode;
}) {
  if (!hasPin) {
    return (
      <div className={styles.emptyPin}>
        <div className={styles.widgetIntro}>
          <h3>{emptyTitle}</h3>
          <span className={styles.stateTag} data-state="pinned">Empty frame</span>
        </div>
        <p className={styles.metaLine}>{emptyHint}</p>
      </div>
    );
  }
  return (
    <div className={styles.pinnedStack}>
      {children}
      {comparison && (
        <div className={styles.comparisonBox} data-direction={comparison.direction}>
          <strong>Live versus pinned</strong>
          <p>{comparison.summary}</p>
          {comparison.deltaLabel && <p>{comparison.deltaLabel}</p>}
        </div>
      )}
      <div className={styles.widgetActions}>
        <button type="button" className={styles.toggleButton} onClick={onRemove}>
          Remove pinned view
        </button>
      </div>
    </div>
  );
}

/** Shared Always-visible three-pane shell for pilot Lessons. */
export default function PilotWorkbenchShell({
  heading,
  tutorAccess,
  tutorReading,
  tutorConversation,
  assessment,
  storageStatus,
  widgetAriaLabel,
  controlledWidgetClosed,
  onWidgetClosed,
  widgetFeedback,
  widgetRenderKey,
  onWidgetRenderFailure,
  onWidgetRendered,
  widget,
  pinned,
  composer,
}: {
  heading: ReactNode;
  tutorAccess?: ReactNode;
  tutorReading: ReactNode;
  tutorConversation?: ReactNode;
  assessment: ReactNode;
  storageStatus: PilotStorageStatus;
  widgetAriaLabel: string;
  controlledWidgetClosed?: boolean;
  onWidgetClosed?: (closed: boolean) => void;
  widgetFeedback?: ReactNode;
  widgetRenderKey?: string;
  onWidgetRenderFailure?:()=>void;
  onWidgetRendered?:()=>void;
  widget: ReactNode;
  pinned: ReactNode;
  composer?: ReactNode;
}) {
  const workbenchRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const widgetTitleRef = useRef<HTMLHeadingElement>(null);
  const focusTarget = useRef<"reopen" | "widget" | null>(null);
  const [localWidgetClosed, setLocalWidgetClosed] = useState(false);
  const widgetClosed = controlledWidgetClosed ?? localWidgetClosed;
  const setWidgetClosed = onWidgetClosed ?? setLocalWidgetClosed;
  const [widthFraction, setWidthFraction] = useState(0.5);
  const [heightFraction, setHeightFraction] = useState(0.5);
  const [widthMeasure, setWidthMeasure] = useState<SplitMeasure>({
    availablePx: 0,
    minFirstPx: WIDTH_SPLIT_MIN_REM.first * 16,
    minSecondPx: WIDTH_SPLIT_MIN_REM.second * 16,
  });
  const [heightMeasure, setHeightMeasure] = useState<SplitMeasure>({
    availablePx: 0,
    minFirstPx: HEIGHT_SPLIT_MIN_REM.first * 16,
    minSecondPx: HEIGHT_SPLIT_MIN_REM.second * 16,
  });

  useEffect(() => {
    const workbench = workbenchRef.current;
    const rightColumn = rightColumnRef.current;
    if (!workbench || !rightColumn) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const trackPx = SPLIT_TRACK_REM * rem;
      const nextWidth: SplitMeasure = {
        availablePx: Math.max(0, workbench.clientWidth - trackPx),
        minFirstPx: WIDTH_SPLIT_MIN_REM.first * rem,
        minSecondPx: WIDTH_SPLIT_MIN_REM.second * rem,
      };
      const nextHeight: SplitMeasure = {
        availablePx: Math.max(0, rightColumn.clientHeight - trackPx),
        minFirstPx: HEIGHT_SPLIT_MIN_REM.first * rem,
        minSecondPx: HEIGHT_SPLIT_MIN_REM.second * rem,
      };
      setWidthMeasure((prev) =>
        prev.availablePx === nextWidth.availablePx &&
        prev.minFirstPx === nextWidth.minFirstPx &&
        prev.minSecondPx === nextWidth.minSecondPx
          ? prev
          : nextWidth,
      );
      setHeightMeasure((prev) =>
        prev.availablePx === nextHeight.availablePx &&
        prev.minFirstPx === nextHeight.minFirstPx &&
        prev.minSecondPx === nextHeight.minSecondPx
          ? prev
          : nextHeight,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(workbench);
    observer.observe(rightColumn);
    measure();
    return () => observer.disconnect();
  }, [widgetClosed]);

  useEffect(() => {
    if (focusTarget.current === "reopen" && widgetClosed) {
      reopenRef.current?.focus({ preventScroll: true });
      focusTarget.current = null;
    }
    if (focusTarget.current === "widget" && !widgetClosed) {
      widgetTitleRef.current?.focus({ preventScroll: true });
      focusTarget.current = null;
    }
  }, [widgetClosed]);

  const tutorPx = widthMeasure.availablePx
    ? clampSplitPx(
        widthFraction * widthMeasure.availablePx,
        widthMeasure.availablePx,
        widthMeasure.minFirstPx,
        widthMeasure.minSecondPx,
      )
    : 0;
  const widgetTopPx = heightMeasure.availablePx
    ? clampSplitPx(
        heightFraction * heightMeasure.availablePx,
        heightMeasure.availablePx,
        heightMeasure.minFirstPx,
        heightMeasure.minSecondPx,
      )
    : 0;

  function moveSplit(measure: SplitMeasure, setFraction: (fraction: number) => void, px: number) {
    if (!measure.availablePx) return;
    setFraction(
      clampSplitPx(px, measure.availablePx, measure.minFirstPx, measure.minSecondPx) /
        measure.availablePx,
    );
  }

  return (
    <div className={styles.shell}>
      <header className={styles.lessonRail}>{heading}</header>

      <div
        className={styles.workbench}
        ref={workbenchRef}
        style={
          widthMeasure.availablePx
            ? ({ "--split-left": `${tutorPx}px` } as CSSProperties)
            : undefined
        }
      >
        <section className={styles.pane} id="tutor-pane" tabIndex={-1} aria-labelledby="tutor-pane-title">
          <header className={styles.paneHead}>
            <div className={styles.paneName}>
              <PaneIcon kind="tutor" />
              <h2 id="tutor-pane-title">Tutor</h2>
            </div>
            <a className={styles.jumpLink} href={widgetClosed ? "#pinned-pane-title" : "#widget-pane-title"}>
              {widgetClosed ? "Jump to Pinned comparison ↓" : "Jump to Widget ↓"}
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
              {tutorConversation}
            </div>
          </div>

          <div className={styles.composerRail}>
            <span className={styles.promptMarker} aria-hidden="true">›</span>
            {composer ?? <span>Public reading and assessment work without signing in. Live Tutor turns arrive in a later update.</span>}
          </div>
        </section>

        <WorkbenchDivider
          orientation="vertical"
          measure={widthMeasure}
          positionPx={tutorPx}
          onPositionPx={(px) => moveSplit(widthMeasure, setWidthFraction, px)}
          onReset={() => setWidthFraction(0.5)}
          labelledBy="tutor-pane-title"
          controls="tutor-pane widget-workspace"
          firstLabel="Tutor"
          secondLabel="Widget workspace"
          helpId="width-resize-help"
        />

        <div
          className={widgetClosed ? `${styles.rightColumn} ${styles.rightColumnClosed}` : styles.rightColumn}
          ref={rightColumnRef}
          id="widget-workspace"
          style={
            !widgetClosed && heightMeasure.availablePx
              ? ({ "--widget-top": `${widgetTopPx}px` } as CSSProperties)
              : undefined
          }
        >
          {widgetClosed ? (
            <div className={styles.closedWidget} role="region" aria-label="Widget closed">
              <div>
                <h3>Widget closed</h3>
                <p className={styles.metaLine}>
                  You closed the live Widget. Your reading, last confirmed inputs and pinned
                  comparison are still here — this is a deliberate close, not an empty or failed view.
                </p>
              </div>
              {widgetFeedback}
              <button
                type="button"
                className={styles.toggleButton}
                ref={reopenRef}
                onClick={() => {
                  const active = document.activeElement;
                  focusTarget.current =
                    active instanceof Element && active.closest('[aria-label="Widget closed"]')
                      ? "widget"
                      : null;
                  setWidgetClosed(false);
                }}
              >
                Reopen Widget
              </button>
            </div>
          ) : (
            <>
              <section className={styles.pane} id="widget-pane" aria-labelledby="widget-pane-title">
                <header className={styles.paneHead}>
                  <div className={styles.paneName}>
                    <PaneIcon kind="widget" />
                    <h2 id="widget-pane-title" tabIndex={-1} ref={widgetTitleRef}>Widget</h2>
                  </div>
                  <div className={styles.paneHeadActions}>
                    <button
                      type="button"
                      className={styles.closeButton}
                      aria-label="Close Widget"
                      title="Close Widget"
                      onClick={() => {
                        // Move focus only when it would otherwise be lost with the closing pane.
                        const active = document.activeElement;
                        focusTarget.current =
                          active instanceof Element && active.closest("#widget-pane")
                            ? "reopen"
                            : null;
                        setWidgetClosed(true);
                      }}
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                    <a className={styles.jumpLink} href="#pinned-pane-title">
                      Jump to Pinned comparison ↓
                    </a>
                    <a className={styles.jumpLink} href="#tutor-pane">
                      Back to Tutor ↑
                    </a>
                  </div>
                </header>
                <div className={styles.paneScroll} role="region" aria-label={widgetAriaLabel} tabIndex={0}>
                  {widgetFeedback}
                  <WidgetRenderBoundary key={widgetRenderKey} onFailure={onWidgetRenderFailure} onRendered={onWidgetRendered}>{widget}</WidgetRenderBoundary>
                </div>
              </section>

              <WorkbenchDivider
                orientation="horizontal"
                measure={heightMeasure}
                positionPx={widgetTopPx}
                onPositionPx={(px) => moveSplit(heightMeasure, setHeightFraction, px)}
                onReset={() => setHeightFraction(0.5)}
                labelledBy="widget-pane-title"
                controls="widget-pane pinned-pane"
                firstLabel="Widget"
                secondLabel="Pinned comparison"
                helpId="height-resize-help"
              />
            </>
          )}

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
              {pinned}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
