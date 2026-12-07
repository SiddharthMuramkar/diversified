"use client";

// Throwaway prototype for ticket #42 of spec #41: Tutor-driven Widget panes,
// Saved notes and the compact Lesson bar for both pilot Lessons, with the
// values the maintainer has to decide exposed as live controls.
// One question: do the layout and the motion feel right at 14- and 16-inch sizes?
// No production file imports this folder; it is reviewed through its standalone export.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { endOfScript, fixtures, type Step, type UiAction } from "./fixtures";
import { AskedIcon, CloseIcon, FoldedIcon, MoonIcon, NotesIcon, OpenedIcon, PinIcon, PinnedIcon, ReplacedIcon, SunIcon, TutorIcon, WidgetIcon } from "./icons";
import { NOTE_LIMIT, NOTE_LINE_LIMIT, captionFor, describeState, initialState, offerTitle, paneSel, paneTitle, reduce, type Event, type Lesson, type Note, type Offer, type Pane, type State, type Turn } from "./model";
import ReviewBar, { type Measured } from "./review";
import Splitter, { clampFraction, fractionLimits } from "./splitter";
import { tuningProperties, writeTuning, type Tuning } from "./tuning";
import { WidgetView, comparisonFor } from "./widgets";

const DESKTOP = "(min-width: 56rem) and (min-height: 40rem)";
const notesKey = (lesson: Lesson) => `pane-prototype-42:notes:${lesson}:v1`;

type Link = { markerTurn?: string; source?: HTMLElement | null; closeNotes?: boolean };
type Plan = { kind: "open" | "close" | "swap"; grow: { key: string; from: HTMLElement | null }[]; fold: { key: string; to: () => HTMLElement | null }[] };
type TutorStep = Extract<Step, { kind: "tutor" }>;

const paneEl = (key: string) => document.querySelector<HTMLElement>(`[data-pane-key="${key}"]`);
const markerEl = (turnId: string | undefined) => (turnId ? document.querySelector<HTMLElement>(`[data-marker="${turnId}"]`) : null);

/** Only a source the learner can actually see may lend its place to a pane. */
function onScreen(element: HTMLElement | null): element is HTMLElement {
  if (!element || !element.isConnected) return false;
  const box = element.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return false;
  if (box.bottom <= 0 || box.top >= window.innerHeight || box.right <= 0 || box.left >= window.innerWidth) return false;
  const scroller = element.closest<HTMLElement>(".pp-scroll");
  if (scroller && getComputedStyle(scroller).overflowY !== "visible") {
    const view = scroller.getBoundingClientRect();
    if (box.top < view.top - 1 || box.bottom > view.bottom + 1) return false;
  }
  return true;
}

function loadNotes(lesson: Lesson): Note[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(notesKey(lesson)) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored
      .filter((note): note is Note => typeof note?.id === "string" && typeof note?.line === "string" && typeof note?.sel?.type === "string")
      .slice(0, NOTE_LIMIT);
  } catch {
    return [];
  }
}

/** The script is pure, so any step can be reached by replaying the ones before it. */
function replay(lesson: Lesson, notes: Note[], target: number): State {
  let state = initialState(lesson, notes);
  for (const step of fixtures[lesson].steps.slice(0, target)) {
    if (step.kind === "tutor") {
      state = reduce(reduce(state, { type: "ask", question: step.question }), { type: "reply", answer: step.answer, action: step.action });
    } else {
      const action = step.perform(state);
      if (action && action !== "open-notes") state = reduce(state, action);
    }
  }
  return { ...state, announcement: "" };
}

function MarkerChip({ turn, state }: { turn: Turn; state: State }) {
  const marker = turn.marker;
  if (!marker) return null;
  const pane = state.panes.find((entry) => entry.key === marker.paneKey);
  const subject = pane && marker.tone !== "folded" ? paneTitle(state, pane) : null;
  const Icon = { opened: OpenedIcon, replaced: ReplacedIcon, folded: FoldedIcon, offered: AskedIcon, asked: AskedIcon, suggested: PinIcon, ignored: null }[marker.tone];
  return (
    <button
      type="button" className="pp-marker" data-tone={marker.tone} aria-disabled={!pane || undefined}
      title={pane ? `Go to ${paneTitle(state, pane)}` : "That pane is no longer open"}
      onClick={() => pane && paneEl(pane.key)?.focus()}
    >
      <span data-marker={turn.id}>
        {Icon && <Icon />}
        {marker.label}
        {subject && <span className="pp-marker-subject"> · {subject}</span>}
      </span>
    </button>
  );
}

function OfferBox({ state, offer, onAccept, onDecline }: { state: State; offer: Offer; onAccept: (source: HTMLElement) => void; onDecline: () => void }) {
  const title = offerTitle(state, offer);
  return (
    <div className="pp-offer" role="group" aria-label="Tutor suggestion">
      <p>
        <strong>{offer.turnId ? "The Tutor suggests" : "Show"} {offer.mode === "open" ? `opening ${title} below` : title}{offer.turnId ? "." : " here?"}</strong>{" "}
        {offer.mode === "open" ? "You closed it earlier, so it was not opened for you." : "Keep your current work, or open it in this pane."}
      </p>
      <div className="pp-actions">
        <button type="button" className="pp-quiet" data-action="accept" onClick={(event) => onAccept(event.currentTarget)}><span>Accept</span></button>
        <button type="button" className="pp-quiet" onClick={onDecline}><span>Decline</span></button>
      </div>
    </div>
  );
}

export default function PanePrototype({
  lesson, initialTheme, initialTuning, initialStep, viewport, navigate,
}: {
  lesson: Lesson;
  initialTheme: "dark" | "light";
  initialTuning: Tuning;
  initialStep: number | null; // a step link replays the script and keeps notes in memory only
  viewport: string;
  navigate: (changes: Record<string, string | null>, reload: boolean) => void;
}) {
  const fixture = fixtures[lesson];
  const persist = initialStep === null;
  const [boot] = useState(() => {
    const loaded = persist ? loadNotes(lesson) : [];
    const start = Math.min(initialStep ?? 0, fixture.steps.length);
    return { loaded, start, state: replay(lesson, loaded, start) };
  });
  const [state, setState] = useState(boot.state);
  const [stepIndex, setStepIndex] = useState(boot.start);
  const [tuning, setTuning] = useState(initialTuning);
  const [theme, setTheme] = useState(initialTheme);
  const [notesOpen, setNotesOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [widthDrag, setWidthDrag] = useState<{ base: number; value: number } | null>(null);
  const [heightDrag, setHeightDrag] = useState<{ base: number; value: number } | null>(null);
  const [sizes, setSizes] = useState({ bench: 0, right: 0, rem: 16 });
  const [measured, setMeasured] = useState<Measured>({ header: 0, viewport: "", layout: "", reduced: false, viewTransitions: true });

  const stateRef = useRef(state);
  const stepRef = useRef(stepIndex);
  const tuningRef = useRef(tuning);
  const sendingRef = useRef(false);
  const timer = useRef(0);
  const transitionToken = useRef(0);
  const benchRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const notesButton = useRef<HTMLButtonElement>(null);

  const reduced = tuning.motion === "reduce" || systemReduced;
  const [top, bottom] = state.panes;
  const pendingTurn = state.turns.find((turn) => turn.answer === null);

  const setStep = (value: number) => {
    stepRef.current = value;
    setStepIndex(value);
  };

  useEffect(() => {
    tuningRef.current = tuning;
    const root = document.documentElement;
    const properties = tuningProperties(tuning);
    for (const [name, value] of Object.entries(properties)) root.style.setProperty(name, value);
    root.dataset.ppGrow = tuning.grow;
    root.dataset.ppEngine = tuning.engine;
    root.dataset.ppMotion = reduced ? "reduce" : "full";
    const query = new URLSearchParams();
    writeTuning(query, tuning);
    navigate(Object.fromEntries(Object.keys(tuning).map((key) => [key, query.get(key)])), false);
  }, [tuning, reduced, navigate]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    navigate({ theme: theme === "light" ? "light" : null }, false);
  }, [theme, navigate]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!persist) return;
    try {
      window.localStorage.setItem(notesKey(lesson), JSON.stringify(state.notes));
    } catch {
      // Storage can be unavailable; the notes then last for this page only.
    }
  }, [persist, lesson, state.notes]);

  // Sizes for the divider limits, and the figures the review bar reads back.
  useEffect(() => {
    const bench = benchRef.current;
    const right = rightRef.current;
    if (!bench || !right) return;
    const desktop = window.matchMedia(DESKTOP);
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setSizes((previous) => {
        const next = { bench: bench.clientWidth - 0.8 * rem, right: right.clientHeight - 0.8 * rem, rem };
        return previous.bench === next.bench && previous.right === next.right && previous.rem === next.rem ? previous : next;
      });
      setMeasured({
        header: Math.round(bench.getBoundingClientRect().top + window.scrollY),
        viewport: `${window.innerWidth} × ${window.innerHeight}`,
        layout: desktop.matches ? "side by side" : "stacked",
        reduced,
        viewTransitions: typeof document.startViewTransition === "function",
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(bench);
    observer.observe(right);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduced, tuning.siteBar, tuning.lessonBar]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (notesOpen && !dialog.open) dialog.show();
    if (!notesOpen && dialog.open) dialog.close();
  }, [notesOpen]);

  // On send, the question moves to the top of the transcript so the reply, and
  // its marker, land in view. Nothing scrolls when the reply arrives.
  useEffect(() => {
    if (!pendingTurn) return;
    document.querySelector(`[data-turn="${pendingTurn.id}"]`)?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }, [pendingTurn?.id]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // A step link opens mid-conversation: show the latest turn, as it would be on screen.
  useEffect(() => {
    if (boot.start > 0) void document.fonts.ready.then(() => document.querySelector(".pp-turn:last-of-type")?.scrollIntoView({ block: "start", behavior: "instant" }));
  }, [boot.start]);

  /** Open, replace, fold-away and close all run through one same-document View Transition. */
  function runTransition(update: () => void, plan: Plan) {
    const root = document.documentElement;
    if (tuningRef.current.engine !== "vt" || typeof document.startViewTransition !== "function") {
      update();
      return;
    }
    const still = root.dataset.ppMotion === "reduce";
    const token = ++transitionToken.current;
    const tagged: HTMLElement[] = [];
    const tag = (element: HTMLElement, key: string, type: string) => {
      element.style.setProperty("view-transition-name", "pp-pane-" + key);
      element.style.setProperty("view-transition-class", type);
      tagged.push(element);
    };
    const untag = (element: HTMLElement) => {
      element.style.removeProperty("view-transition-class");
      if (!element.matches("[data-pane-key]")) element.style.removeProperty("view-transition-name");
    };
    // Before: the marker (or the control the learner used) carries the new pane's name.
    const sources = still ? [] : plan.grow.filter((entry) => onScreen(entry.from));
    sources.forEach((entry) => tag(entry.from!, entry.key, "pp-source"));
    root.dataset.ppVt = plan.kind;
    const transition = document.startViewTransition(() => {
      sources.forEach((entry) => untag(entry.from!));
      update();
      if (still) return;
      // After: the pane carries it, so it grows out of that spot. A folding pane hands its name to the marker.
      for (const entry of sources) {
        const pane = paneEl(entry.key);
        if (!pane) continue;
        pane.style.setProperty("view-transition-class", "pp-pane pp-grow");
        tagged.push(pane);
      }
      for (const entry of plan.fold) {
        const to = entry.to();
        if (onScreen(to)) tag(to, entry.key, "pp-fold");
      }
    });
    const clean = () => {
      tagged.forEach(untag);
      if (transitionToken.current === token) delete root.dataset.ppVt;
    };
    transition.finished.then(clean, clean);
    transition.ready.catch(() => {});
  }

  function commit(after: State, link: Link = {}) {
    const before = stateRef.current;
    if (after === before) return;
    const added = after.panes.filter((pane) => !before.panes.some((entry) => entry.key === pane.key));
    const removed = before.panes.filter((pane) => !after.panes.some((entry) => entry.key === pane.key));
    const active = document.activeElement;
    const focusLeaves = removed.some((pane) => paneEl(pane.key)?.contains(active)) || Boolean(link.closeNotes && dialogRef.current?.contains(active));
    // The model moves on at once, so a second action never starts from a stale state;
    // the page follows inside the transition.
    stateRef.current = after;
    const update = () => {
      flushSync(() => {
        setState(after);
        if (link.closeNotes) setNotesOpen(false);
      });
      // Focus never moves on its own; it is rescued only when its pane went away.
      if (focusLeaves) {
        const target = added[0] ?? after.panes[0];
        (target ? paneEl(target.key) : document.getElementById("pp-closed"))?.focus({ preventScroll: true });
      }
    };
    if (added.length === 0 && removed.length === 0) {
      update();
      return;
    }
    const swap = added.length === 1 && removed.length === 1;
    const crossfade = swap && tuningRef.current.replace === "crossfade";
    const from = link.source ?? markerEl(link.markerTurn);
    runTransition(update, {
      kind: crossfade ? "swap" : added.length > 0 ? "open" : "close",
      grow: crossfade ? [] : added.map((pane) => ({ key: pane.key, from })),
      fold: swap ? [] : removed.map((pane) => ({ key: pane.key, to: () => markerEl(link.markerTurn ?? pane.openedBy) })),
    });
  }

  function noteLearner(action: Event | UiAction) {
    const step = fixture.steps[stepRef.current];
    if (step?.kind === "learner" && step.matches(action)) setStep(stepRef.current + 1);
  }

  function act(event: Event, source?: HTMLElement | null) {
    const after = reduce(stateRef.current, event);
    noteLearner(event);
    commit(after, event.type === "answer-close" ? { markerTurn: event.turnId } : event.type === "open-note" ? { source, closeNotes: true } : { source });
  }

  function deliver(step: TutorStep | undefined) {
    sendingRef.current = false;
    setSending(false);
    const before = stateRef.current;
    const turn = before.turns.find((entry) => entry.answer === null);
    const after = reduce(before, { type: "reply", answer: step ? step.answer : endOfScript, action: step ? step.action : null });
    const samePanes = after.panes.length === before.panes.length && after.panes.every((pane, index) => pane.key === before.panes[index].key);
    if (!samePanes) {
      // The message lands first, so the pane can grow out of, or fold into, its marker.
      const message: State = { ...before, turns: after.turns };
      stateRef.current = message;
      flushSync(() => setState(message));
    }
    commit(after, { markerTurn: turn?.id });
  }

  function ask(typed: string) {
    if (sendingRef.current) return;
    const steps = fixture.steps;
    let index = stepRef.current;
    while (index < steps.length && steps[index].kind !== "tutor") index += 1;
    const step = steps[index];
    const tutorStep = step?.kind === "tutor" ? step : undefined;
    const asked = reduce(stateRef.current, { type: "ask", question: typed.trim() || tutorStep?.question || "Tell me more." });
    stateRef.current = asked;
    setState(asked);
    setStep(tutorStep ? index + 1 : steps.length);
    sendingRef.current = true;
    setSending(true);
    timer.current = window.setTimeout(() => deliver(tutorStep), tuningRef.current.replyDelay);
  }

  function openNotes() {
    setNotesOpen(true);
    noteLearner("open-notes");
  }

  function closeNotes(returnFocus: boolean) {
    setNotesOpen(false);
    if (returnFocus) notesButton.current?.focus();
  }

  function next() {
    const step = fixture.steps[stepRef.current];
    if (!step || sendingRef.current) return;
    if (step.kind === "tutor") return ask("");
    const action = step.perform(stateRef.current);
    if (action === null) return setStep(stepRef.current + 1);
    if (action === "open-notes") return openNotes();
    const source =
      action.type === "pin" ? paneEl(action.paneKey)?.querySelector<HTMLElement>('[data-action="pin"]')
      : action.type === "accept-offer" && action.paneKey ? paneEl(action.paneKey)?.querySelector<HTMLElement>('[data-action="accept"]')
      : action.type === "open-note" ? document.querySelector<HTMLElement>(`[data-note="${action.noteId}"] [data-action="open-beside"]`) ?? notesButton.current
      : null;
    act(action, source);
  }

  function jump(target: number) {
    window.clearTimeout(timer.current);
    sendingRef.current = false;
    setSending(false);
    const fresh = target === 0 ? initialState(lesson, stateRef.current.notes) : replay(lesson, boot.loaded, target);
    stateRef.current = fresh;
    setState(fresh);
    setStep(target);
    setNotesOpen(false);
    setWidthDrag(null);
    setHeightDrag(null);
  }

  const widthLimits = fractionLimits(sizes.bench, 20 * sizes.rem, 22 * sizes.rem);
  const heightLimits = fractionLimits(sizes.right, 10 * sizes.rem, 10 * sizes.rem);
  const width = clampFraction(widthDrag?.base === tuning.tutorWidth ? widthDrag.value : tuning.tutorWidth / 100, widthLimits);
  const height = clampFraction(heightDrag?.base === tuning.paneSplit ? heightDrag.value : tuning.paneSplit / 100, heightLimits);
  const columns = `minmax(0, ${width}fr) var(--pp-splitter) minmax(0, ${1 - width}fr)`;
  const rows = state.panes.length === 2 ? `${height}fr var(--pp-splitter) ${1 - height}fr` : "1fr 0rem 0fr";
  const percent = (value: number) => Math.round(value * 100);

  const renderPane = (pane: Pane, slot: "top" | "bottom") => {
    const sel = paneSel(state, pane);
    const title = paneTitle(state, pane);
    const pinned = pane.content.kind === "pinned";
    const note = pane.content.kind === "pinned" ? state.notes.find((entry) => entry.id === (pane.content as { noteId: string }).noteId) : undefined;
    const other = slot === "top" ? bottom : top;
    const liveBeside = pinned && other?.content.kind === "live" ? other.content.sel : null;
    const comparison = pinned ? comparisonFor(liveBeside, sel) : null;
    const titleId = `pp-pane-${slot}-title`;
    return (
      <section
        key={pane.key} className="pp-pane pp-widget-pane" id={`pp-pane-${slot}`} data-slot={slot} data-pane-key={pane.key} data-kind={pane.content.kind}
        aria-labelledby={titleId} tabIndex={-1} style={{ viewTransitionName: `pp-pane-${pane.key}` } as CSSProperties}
      >
        <header className="pp-pane-head">
          <div className="pp-pane-name">
            {pinned ? <PinnedIcon /> : <WidgetIcon />}
            <h2 id={titleId}>{title}</h2>
            <span className="pp-state" data-state={pane.content.kind}>{pinned ? "Pinned view" : "Live"}</span>
          </div>
          <div className="pp-pane-jumps">
            <a className="pp-jump" href="#pp-tutor-title">Jump to Tutor ↑</a>
            {slot === "top" && bottom && <a className="pp-jump" href="#pp-pane-bottom">Jump to {bottom.content.kind === "pinned" ? "Pinned view" : paneTitle(state, bottom)} ↓</a>}
          </div>
          <div className="pp-pane-actions">
            {!pinned && (
              <button type="button" className="pp-icon-button" data-action="pin" aria-label="Pin this view" data-tip="Pin this view" onClick={(event) => act({ type: "pin", paneKey: pane.key }, event.currentTarget)}>
                <PinIcon />
              </button>
            )}
            <button type="button" className="pp-icon-button" data-action="close" aria-label={`Close ${title}`} data-tip={`Close ${title}`} onClick={() => act({ type: "close", paneKey: pane.key })}>
              <CloseIcon />
            </button>
          </div>
        </header>
        <div className="pp-scroll" role="region" aria-label={`${title}${pinned ? " Pinned view" : " Widget"}`} tabIndex={0}>
          {pane.offer && (
            <OfferBox state={state} offer={pane.offer} onAccept={(source) => act({ type: "accept-offer", paneKey: pane.key }, source)} onDecline={() => act({ type: "decline-offer", paneKey: pane.key })} />
          )}
          {pane.pinPrompt && (
            <div className="pp-offer" role="group" aria-label="Tutor suggestion">
              <p><strong>The Tutor suggests pinning this view.</strong> It is saved to Saved notes and stays fixed beside the live Widget.</p>
              <div className="pp-actions">
                <button type="button" className="pp-quiet" onClick={(event) => act({ type: "pin", paneKey: pane.key }, event.currentTarget)}><span>Pin this view</span></button>
                <button type="button" className="pp-quiet" onClick={() => act({ type: "dismiss-pin-prompt", paneKey: pane.key })}><span>Not now</span></button>
              </div>
            </div>
          )}
          {pinned && note && (
            <div className="pp-pinned-head">
              <p className="pp-caption">{captionFor(sel)}</p>
              <label className="pp-line">
                <span className="visually-hidden">Your line for this note</span>
                <input type="text" value={note.line} maxLength={NOTE_LINE_LIMIT} placeholder="Add a line of your own" onChange={(event) => act({ type: "note-line", noteId: note.id, line: event.currentTarget.value })} />
              </label>
              {comparison && (
                <div className="pp-compare" data-direction={comparison.direction}>
                  <strong>Live versus pinned</strong>
                  <p>{comparison.summary}</p>
                </div>
              )}
            </div>
          )}
          <WidgetView sel={sel} frozen={pinned} onEdit={(next) => act({ type: "edit", paneKey: pane.key, sel: next })} />
        </div>
      </section>
    );
  };

  return (
    <div className="pp-app">
      <a className="skip-link" href="#pp-main">Skip to content</a>
      <header className="site-header pp-site">
        <div className="pp-site-bar">
          <span className="brand pp-brand">
            <svg className="brand-mark" aria-hidden="true" viewBox="0 0 20 20" fill="none"><rect x="1" y="1" width="18" height="18" rx="4" stroke="currentColor" opacity="0.5" /><path d="M5 14.5h10M6.5 12v1m3-4v4m3-6.5V13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            <span className="brand-wordmark">Diversified</span>
          </span>
          <nav className="pp-site-nav" aria-label="Site"><span aria-current="page">Topics</span><span>About</span></nav>
          <button type="button" className="pp-icon-button" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} data-tip={theme === "dark" ? "Light theme" : "Dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <div className="pp-lesson-bar">
        <div className="pp-lesson-row">
          <nav className="pp-crumbs" aria-label="Breadcrumbs">
            <ol>
              <li><a href="#pp-main" onClick={(event) => event.preventDefault()}>Topics</a></li>
              <li><a href="#pp-main" onClick={(event) => event.preventDefault()}>{fixture.topic}</a></li>
              <li><h1 id="lesson-title">{fixture.title}</h1></li>
            </ol>
          </nav>
          <div className="pp-lesson-end">
            <p className="pp-lesson-tag">
              <span>{fixture.position}</span>
              <time dateTime={`PT${fixture.minutes}M`}>{fixture.minutes} min</time>
              <span className="status-tag" data-status="Available">Available</span>
            </p>
            <button ref={notesButton} type="button" className="pp-quiet pp-notes-button" aria-expanded={notesOpen} aria-controls="pp-notes" onClick={() => (notesOpen ? closeNotes(false) : openNotes())} onKeyDown={(event) => { if (event.key === "Escape" && notesOpen) closeNotes(false); }}>
              <span><NotesIcon />Saved notes · {state.notes.length}</span>
            </button>
          </div>
        </div>
      </div>

      <main id="pp-main" className="pp-main" tabIndex={-1}>
        <div className="pp-workbench" ref={benchRef} style={{ "--pp-cols": columns } as CSSProperties}>
          <section className="pp-pane pp-tutor" id="pp-tutor" aria-labelledby="pp-tutor-title">
            <header className="pp-pane-head">
              <div className="pp-pane-name"><TutorIcon /><h2 id="pp-tutor-title" tabIndex={-1}>Tutor</h2></div>
              <div className="pp-pane-jumps">
                {top ? <a className="pp-jump" href="#pp-pane-top">Jump to {paneTitle(state, top)} ↓</a> : <a className="pp-jump" href="#pp-closed">Jump to Widget closed ↓</a>}
              </div>
            </header>
            <div className="pp-scroll" role="region" aria-label="Lesson guide and Tutor conversation" tabIndex={0}>
              <div className="pp-stream">
                <article className="pp-guide">
                  <p className="pp-eyebrow">{fixture.guideTitle}</p>
                  {fixture.guide.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </article>
                <div className="pp-log" role="log" aria-label="Tutor conversation">
                  {state.turns.map((turn) => (
                    <article key={turn.id} className="pp-turn" data-turn={turn.id}>
                      <div className="pp-message" data-speaker="learner">
                        <p className="pp-eyebrow">You</p>
                        <p>{turn.question}</p>
                      </div>
                      <div className="pp-message" data-speaker="tutor">
                        <p className="pp-eyebrow-row"><span className="pp-eyebrow">Tutor</span><MarkerChip turn={turn} state={state} /></p>
                        {turn.answer === null ? <p className="pp-meta">Tutor is answering…</p> : turn.answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        {turn.closeQuestion && (
                          <div className="pp-ask" role="group" aria-label="Close question">
                            {turn.closeQuestion.answer === "pending" ? (
                              <>
                                <p><strong>Close {turn.closeQuestion.title}?</strong> Anything you pinned stays in Saved notes either way.</p>
                                <div className="pp-actions">
                                  <button type="button" className="pp-quiet" onClick={() => act({ type: "answer-close", turnId: turn.id, answer: "close" })}><span>Close it</span></button>
                                  <button type="button" className="pp-quiet" onClick={() => act({ type: "answer-close", turnId: turn.id, answer: "keep" })}><span>Keep it</span></button>
                                </div>
                              </>
                            ) : (
                              <p className="pp-meta">{turn.closeQuestion.answer === "closed" ? "Closed. Anything you pinned is still in Saved notes." : "You kept it open."}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
                {state.turns.length > 0 && <div className="pp-stream-spacer" aria-hidden="true" />}
              </div>
            </div>
            <form
              className="pp-composer"
              onSubmit={(event) => {
                event.preventDefault();
                if (sendingRef.current) return;
                ask(draft);
                setDraft("");
              }}
            >
              <p className="pp-composer-hint"><span aria-hidden="true">›</span> Fixture Tutor: “Ask Tutor” plays the next scripted reply. A draft you are typing is never touched by a reply.</p>
              <div className="pp-composer-row">
                <textarea
                  name="question" rows={2} aria-label="Ask the Tutor about this Lesson" placeholder={fixture.placeholder + ", or leave this empty to send the scripted question"}
                  value={draft} onChange={(event) => setDraft(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <button type="submit" className="button" disabled={sending}>Ask Tutor</button>
              </div>
            </form>
          </section>

          <Splitter
            orientation="vertical" fraction={width} limits={widthLimits} label="Resize Tutor and Widget panes" controls="pp-tutor pp-widgets"
            valueText={`${percent(width)}% Tutor, ${100 - percent(width)}% Widget panes`} tip={`Resize panes · Double-click to reset to ${tuning.tutorWidth}:${100 - tuning.tutorWidth}`}
            onChange={(value) => setWidthDrag({ base: tuning.tutorWidth, value })} onReset={() => setWidthDrag(null)}
          />

          <div className="pp-right" id="pp-widgets" ref={rightRef} data-panes={state.panes.length} style={{ "--pp-rows": rows } as CSSProperties}>
            {state.panes.length === 0 && (
              <section className="pp-closed" id="pp-closed" aria-labelledby="pp-closed-title" tabIndex={-1}>
                <h2 id="pp-closed-title">Widget closed</h2>
                <p className="pp-meta">Your Lesson and the Tutor conversation are unchanged. Saved notes are still in the Lesson bar.</p>
                {state.cardOffer && (
                  <OfferBox state={state} offer={state.cardOffer} onAccept={(source) => act({ type: "accept-offer", paneKey: null }, source)} onDecline={() => act({ type: "decline-offer", paneKey: null })} />
                )}
                <div className="pp-actions">
                  <button type="button" className="pp-quiet" onClick={(event) => act({ type: "reopen" }, event.currentTarget)}><span>Reopen Widget</span></button>
                </div>
              </section>
            )}
            {top && renderPane(top, "top")}
            {top && bottom && (
              <Splitter
                key="split" orientation="horizontal" fraction={height} limits={heightLimits} label="Resize the top and bottom Widget panes" controls="pp-pane-top pp-pane-bottom"
                valueText={`${percent(height)}% top pane, ${100 - percent(height)}% bottom pane`} tip={`Resize panes · Double-click to reset to ${tuning.paneSplit}:${100 - tuning.paneSplit}`}
                onChange={(value) => setHeightDrag({ base: tuning.paneSplit, value })} onReset={() => setHeightDrag(null)}
              />
            )}
            {bottom && renderPane(bottom, "bottom")}

            <dialog
              ref={dialogRef} id="pp-notes" className="pp-notes" aria-labelledby="pp-notes-title"
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                closeNotes(true);
              }}
            >
              <header className="pp-notes-head">
                <h2 id="pp-notes-title">Saved notes · {state.notes.length}</h2>
                <button type="button" className="pp-icon-button" aria-label="Close Saved notes" data-tip="Close Saved notes" onClick={() => closeNotes(true)}><CloseIcon /></button>
              </header>
              <div className="pp-notes-body">
                <p className="pp-meta">
                  {persist ? "Kept in this browser for this Lesson, newest first. " : "This is a step link, so notes last for this page only. "}
                  The Tutor never saves or deletes a note.
                </p>
                {state.notice && <p className="pp-notice" role="status">{state.notice}</p>}
                {state.notes.length === 0 && <p className="pp-empty">No notes yet. Pin a view with the pin icon in a pane’s title bar and it is saved here.</p>}
                <ul>
                  {state.notes.map((note) => (
                    <li key={note.id} data-note={note.id}>
                      <p className="pp-caption">{captionFor(note.sel)}</p>
                      <label className="pp-line">
                        <span className="visually-hidden">Your line for this note</span>
                        <input type="text" value={note.line} maxLength={NOTE_LINE_LIMIT} placeholder="Add a line of your own" onChange={(event) => act({ type: "note-line", noteId: note.id, line: event.currentTarget.value })} />
                      </label>
                      <div className="pp-actions">
                        <button type="button" className="pp-quiet" data-action="open-beside" onClick={(event) => act({ type: "open-note", noteId: note.id }, event.currentTarget)}><span>Open beside</span></button>
                        <button type="button" className="pp-quiet" onClick={() => act({ type: "delete-note", noteId: note.id })}><span>Delete</span></button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </dialog>
          </div>
        </div>
        <p className="visually-hidden" role="status" data-announcement="">{state.announcement}</p>
      </main>

      <ReviewBar
        lesson={lesson} steps={fixture.steps} stepIndex={stepIndex} sending={sending} onNext={next} onJump={jump}
        onLesson={(value) => navigate({ lesson: value === "company-accounts" ? null : value, step: null }, true)}
        tuning={tuning}
        onTuning={(value) => {
          setTuning(value);
          if (value.tutorWidth !== tuning.tutorWidth) setWidthDrag(null);
          if (value.paneSplit !== tuning.paneSplit) setHeightDrag(null);
        }}
        theme={theme} onTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
        viewport={viewport} onViewport={(value) => navigate({ viewport: value === "window" ? null : value }, true)}
        measured={measured} stateLines={describeState(state)}
      />
    </div>
  );
}
