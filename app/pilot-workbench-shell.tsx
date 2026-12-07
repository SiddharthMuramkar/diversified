"use client";

import {
  Component,
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  HEIGHT_SPLIT_MIN_REM,
  OPENING_SPLIT,
  SPLIT_TRACK_REM,
  WIDTH_SPLIT_MIN_REM,
  applySplitKey,
  clampSplitPx,
  openingSplitFraction,
  splitBounds,
  splitPercent,
  type SplitOrientation,
} from "@/lib/pilot/workbench";
import styles from "./pilot-workbench.module.css";

class WidgetRenderBoundary extends Component<{children:ReactNode;onFailure:()=>void;onRendered:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidMount(){if(!this.state.failed) this.props.onRendered?.();}
  componentDidUpdate(){if(!this.state.failed) this.props.onRendered();}
  componentDidCatch(){this.props.onFailure?.();}
  render(){
    if(!this.state.failed) return this.props.children;
    return <div role="status" className={styles.widgetActions}>
      <p>Widget display failed. Your Lesson, draft and Pinned views are unchanged.</p>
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
  // Before the first measure the panes sit at the opening split, so that is what the divider reports.
  const openingPercent = Math.round(openingSplitFraction(orientation) * 100);
  const openingRatio = `${openingPercent}:${100 - openingPercent}`;
  const currentPercent = percent(positionPx, openingPercent);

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
        title={`Resize panes · Double-click to reset to ${openingRatio}`}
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
          {`${orientation === "vertical" ? "Left and Right" : "Up and Down"} arrows resize the panes by 36 pixels. Home and End move to the limits. Enter resets the split to ${openingRatio}.`}
        </span>
      </div>
    </>
  );
}

/** The live-versus-pinned comparison shown under a Pinned view when the other pane shows the same Widget live. */
export function PinnedViewComparison({ comparison }: { comparison: { direction: string; summary: string; deltaLabel?: string } }) {
  return (
    <div className={styles.comparisonBox} data-direction={comparison.direction}>
      <strong>Live versus pinned</strong>
      <p>{comparison.summary}</p>
      {comparison.deltaLabel && <p>{comparison.deltaLabel}</p>}
    </div>
  );
}

/** One Widget pane as the shell renders it. `key` stays with the pane when it moves up. */
export type ShellWidgetPane = {
  key: string;
  position: "top" | "bottom";
  view: "live" | "pinned";
  /** Names the pane's scroll region. */
  regionLabel: string;
  feedback: ReactNode;
  /** A new value mounts the pane's Widget afresh. */
  renderKey: string;
  onClose: () => void;
  onRendered: () => void;
  onRenderFailure: () => void;
  children: ReactNode;
};

/** The two tracks either side of a divider: the measured size of the first, or before
 * the first measure (and in the server render) the opening split as fractions. */
function splitTracks(first: string, second: string, firstPx: number | null, opening: number): CSSProperties {
  return (firstPx === null
    ? { [first]: `${opening}fr`, [second]: `${1 - opening}fr` }
    : { [first]: `${firstPx}px`, [second]: "1fr" }) as CSSProperties;
}

const paneId = (position: ShellWidgetPane["position"]) => (position === "top" ? "widget-pane" : "widget-pane-bottom");
const paneTitle = ({ position, view }: Pick<ShellWidgetPane, "position" | "view">) =>
  view === "pinned" ? "Pinned view" : position === "top" ? "Widget" : "Widget below";

/** Shared pilot Lesson workspace: the Tutor beside one or two Widget panes, top then bottom. */
export default function PilotWorkbenchShell({
  heading,
  tutorAccess,
  tutorReading,
  tutorConversation,
  assessment,
  storageStatus,
  panes,
  closedFeedback,
  onReopen,
  announcement,
  composer,
}: {
  heading: ReactNode;
  tutorAccess?: ReactNode;
  tutorReading: ReactNode;
  tutorConversation?: ReactNode;
  assessment: ReactNode;
  storageStatus: PilotStorageStatus;
  /** Zero, one or two panes, top first. */
  panes: readonly ShellWidgetPane[];
  /** Messages shown in the "Widget closed" card when no pane is open. */
  closedFeedback: ReactNode;
  onReopen: () => void;
  /** The latest open, replace or close; a new key is a new announcement. */
  announcement: { text: string; key: number } | null;
  composer?: ReactNode;
}) {
  const workbenchRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const regions = useRef(new Map<string, HTMLElement>());
  /** The element that last had focus in the Widget column, and the pane it was in. */
  const focused = useRef<{ element: Element; pane: string | null } | null>(null);
  const [top, bottom] = panes;
  const [widthFraction, setWidthFraction] = useState<number>(OPENING_SPLIT.tutorWidth);
  const [heightFraction, setHeightFraction] = useState<number>(OPENING_SPLIT.topPaneHeight);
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
  }, [panes.length]);

  // Focus never moves on its own. Only when the focused element went away with its
  // pane or its message does focus go to that pane's region, the remaining pane's
  // region, or the "Reopen Widget" button, never to the document body.
  useLayoutEffect(() => {
    const last = focused.current;
    if (!last || last.element.isConnected) return;
    focused.current = null;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const target = (last.pane && regions.current.get(last.pane)) || (top && regions.current.get(top.key)) || reopenRef.current;
    target?.focus({ preventScroll: true });
  });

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

  const columnClass = [
    styles.rightColumn,
    panes.length === 0 && styles.rightColumnClosed,
    panes.length === 1 && styles.rightColumnSingle,
  ].filter(Boolean).join(" ");

  return (
    <div className={styles.shell}>
      {heading}

      <div
        className={styles.workbench}
        ref={workbenchRef}
        style={splitTracks("--split-left", "--split-right", widthMeasure.availablePx ? tutorPx : null, OPENING_SPLIT.tutorWidth)}
      >
        <section className={styles.pane} id="tutor-pane" tabIndex={-1} aria-labelledby="tutor-pane-title">
          <header className={styles.paneHead}>
            <div className={styles.paneName}>
              <PaneIcon kind="tutor" />
              <h2 id="tutor-pane-title">Tutor</h2>
            </div>
            <a className={styles.jumpLink} href={top ? "#widget-pane-title" : "#widget-closed"}>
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
          onReset={() => setWidthFraction(OPENING_SPLIT.tutorWidth)}
          labelledBy="tutor-pane-title"
          controls="tutor-pane widget-workspace"
          firstLabel="Tutor"
          secondLabel="Widget panes"
          helpId="width-resize-help"
        />

        <div
          className={columnClass}
          ref={rightColumnRef}
          id="widget-workspace"
          onFocus={(event) => {
            const pane = event.target.closest("[data-pane-key]")?.getAttribute("data-pane-key") ?? null;
            focused.current = { element: event.target, pane };
          }}
          onBlur={(event) => {
            // The learner moved focus elsewhere: nothing to restore later. A removed element is kept for the check above.
            const element = event.target;
            queueMicrotask(() => {
              if (focused.current?.element === element && element.isConnected) focused.current = null;
            });
          }}
          style={bottom ? splitTracks("--widget-top", "--widget-bottom", heightMeasure.availablePx ? widgetTopPx : null, OPENING_SPLIT.topPaneHeight) : undefined}
        >
          {!top && (
            <div className={styles.closedWidget} id="widget-closed" role="region" aria-label="Widget closed">
              <div>
                <h3>Widget closed</h3>
                <p className={styles.metaLine}>
                  You closed the Widget. Your reading, last confirmed inputs and Pinned views are still
                  kept — this is a deliberate close, not an empty or failed view.
                </p>
              </div>
              {closedFeedback}
              <button type="button" className={styles.toggleButton} ref={reopenRef} onClick={onReopen}>
                Reopen Widget
              </button>
            </div>
          )}

          {panes.map((pane, index) => {
            const id = paneId(pane.position);
            const title = paneTitle(pane);
            const below = index === 0 ? bottom : undefined;
            return (
              <Fragment key={pane.key}>
                {index === 1 && top && (
                  <WorkbenchDivider
                    orientation="horizontal"
                    measure={heightMeasure}
                    positionPx={widgetTopPx}
                    onPositionPx={(px) => moveSplit(heightMeasure, setHeightFraction, px)}
                    onReset={() => setHeightFraction(OPENING_SPLIT.topPaneHeight)}
                    labelledBy="widget-pane-title"
                    controls="widget-pane widget-pane-bottom"
                    firstLabel={paneTitle(top)}
                    secondLabel={title}
                    helpId="height-resize-help"
                  />
                )}
                <section className={styles.pane} id={id} aria-labelledby={`${id}-title`} data-pane-key={pane.key}>
                  <header className={styles.paneHead}>
                    <div className={styles.paneName}>
                      <PaneIcon kind={pane.view === "pinned" ? "pin" : "widget"} />
                      <h2 id={`${id}-title`} tabIndex={-1}>{title}</h2>
                    </div>
                    <div className={styles.paneHeadActions}>
                      <button
                        type="button"
                        className={styles.closeButton}
                        aria-label={`Close ${title}`}
                        title={`Close ${title}`}
                        onClick={pane.onClose}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                      {below && (
                        <a className={styles.jumpLink} href={`#${paneId(below.position)}-title`}>
                          Jump to {paneTitle(below)} ↓
                        </a>
                      )}
                      <a className={styles.jumpLink} href="#tutor-pane">
                        Back to Tutor ↑
                      </a>
                    </div>
                  </header>
                  <div
                    className={styles.paneScroll}
                    role="region"
                    aria-label={pane.regionLabel}
                    tabIndex={0}
                    ref={(element) => {
                      if (element) regions.current.set(pane.key, element);
                      else regions.current.delete(pane.key);
                    }}
                  >
                    {pane.feedback}
                    <WidgetRenderBoundary key={pane.renderKey} onFailure={pane.onRenderFailure} onRendered={pane.onRendered}>
                      {pane.children}
                    </WidgetRenderBoundary>
                  </div>
                </section>
              </Fragment>
            );
          })}
        </div>
      </div>

      <p className={styles.visuallyHidden} role="status" id="widget-pane-announcements">
        {announcement && <span key={announcement.key}>{announcement.text}</span>}
      </p>
    </div>
  );
}
