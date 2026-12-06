"use client";

// Throwaway Wayfinder review only. Three lower-card roles in both existing pilot Lesson routes.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { pilots, type PilotLesson } from "./fixtures";
import PreviewHeader from "./preview-header";

const variants = [
  ["A", "Filing desk"],
  ["B", "Pin a comparison"],
  ["C", "Assessment dock"],
] as const;
type Variant = (typeof variants)[number][0];
type WidgetState = "active" | "empty" | "loading" | "error" | "refresh-error";
type Message = { speaker: "Tutor" | "You"; text: string };
const states: [WidgetState, string][] = [
  ["active", "Active"], ["empty", "Empty"], ["loading", "Loading"],
  ["error", "Error on first load"], ["refresh-error", "Error with a previous view"],
];

export function isVariant(value: unknown): value is Variant {
  return variants.some(([key]) => value === key);
}

export default function WorkspacePrototype({
  lesson, initialVariant, initialTheme, breadcrumbs, standalone = false,
}: {
  lesson: PilotLesson; initialVariant: Variant; initialTheme?: "light" | "dark"; breadcrumbs?: ReactNode; standalone?: boolean;
}) {
  const pilot = pilots[lesson];
  const [variant, setVariant] = useState(initialVariant);
  const [theme, setTheme] = useState(initialTheme);
  const [widget, setWidget] = useState<WidgetState>("active");
  const [viewIndex, setView] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [turnError, setTurnError] = useState(false);
  const [failNextReply, setFailNextReply] = useState(false);
  const [loadingWithPrevious, setLoadingWithPrevious] = useState(false);
  const [status, setStatus] = useState("");
  const [assessment, setAssessment] = useState<"idle" | "question" | "practice" | "complete">("idle");
  const [item, setItem] = useState(0);
  const [coached, setCoached] = useState<number[]>([]);
  const [answer, setAnswer] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const transcript = useRef<HTMLDivElement>(null);
  const widgetHeading = useRef<HTMLHeadingElement>(null);
  const assessmentHeading = useRef<HTMLHeadingElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const retryTimer = useRef<number | undefined>(undefined);
  const scrollNewReply = useRef(false);
  const focusAssessment = useRef(false);
  const view = pilot.views[viewIndex];
  const confirmed = widget === "active" || widget === "refresh-error" || loadingWithPrevious;
  const position = variants.findIndex(([key]) => key === variant);

  useEffect(() => () => window.clearTimeout(retryTimer.current), []);
  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (scrollNewReply.current && transcript.current && getComputedStyle(transcript.current).overflowY === "auto") {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
    scrollNewReply.current = false;
  }, [messages]);
  useEffect(() => {
    if (focusAssessment.current) assessmentHeading.current?.focus();
    focusAssessment.current = false;
  }, [assessment, item]);

  function chooseVariant(offset: number) {
    const next = variants[(position + variants.length + offset) % variants.length][0];
    const url = new URL(window.location.href);
    url.searchParams.set("variant", next);
    window.history.replaceState(window.history.state, "", url);
    setVariant(next);
    setStatus(variants.find(([key]) => key === next)![1] + " variant selected.");
  }

  function selectState(next: WidgetState) {
    window.clearTimeout(retryTimer.current);
    setWidget(next);
    setLoadingWithPrevious(false);
    setStatus({
      active: "Widget ready.", empty: "No Widget is open.", loading: "Opening Widget.",
      error: "Widget didn’t open. Retry is available.",
      "refresh-error": "Widget didn’t update. Previous view is still in the workspace.",
    }[next]);
  }

  function retryWidget() {
    selectState("loading");
    setLoadingWithPrevious(widget === "refresh-error");
    // Retry button is being replaced; return focus to a stable point before the update.
    widgetHeading.current?.focus();
    retryTimer.current = window.setTimeout(() => selectState("active"), 650);
  }

  function append(...newMessages: Message[]) {
    const log = transcript.current;
    scrollNewReply.current = !!log && log.scrollHeight - log.clientHeight - log.scrollTop < 72;
    setMessages((previous) => [...previous, ...newMessages]);
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || turnError) return;
    setDraft("");
    append({ speaker: "You", text });
    if (failNextReply) {
      setFailNextReply(false);
      setTurnError(true);
      setStatus("Simulated Tutor reply failed. Your question and the workspace are unchanged.");
    } else {
      append({ speaker: "Tutor", text: "This prototype only has prepared replies. Use “Play sample exchange” to try this Lesson’s teaching flow." });
      setStatus("Fixture reply added to the conversation.");
    }
  }

  function playExchange() {
    append(
      { speaker: "You", text: pilot.learnerQuestion },
      { speaker: "Tutor", text: pilot.reply },
    );
    setStatus("Sample exchange added to the conversation.");
  }

  function startAssessment() {
    focusAssessment.current = true;
    setAssessment("question");
    setStatus("Final assessment started. Sample question, no Lesson credit.");
  }

  function helpWithItem() {
    append(
      { speaker: "You", text: "Can you help me with this assessment question?" },
      { speaker: "Tutor", text: pilot.assessment[item].feedback + " Try a different question to demonstrate this without help." },
    );
    setCoached((previous) => [...previous, item]);
    setAssessment("practice");
    setFeedback("");
    setAnswer(null);
    setStatus("Coached question moved to practice. No credit recorded.");
    composer.current?.focus();
  }

  function nextItem() {
    const next = pilot.assessment.findIndex((_, index) => !coached.includes(index));
    if (next < 0) return;
    focusAssessment.current = true;
    setItem(next);
    setAssessment("question");
    setStatus("Different sample question is ready.");
  }

  const assessmentCard = (
    <section className="pw-support" aria-labelledby="pw-assess-title">
      <h3 id="pw-assess-title" tabIndex={-1} ref={assessmentHeading}>Final assessment</h3>
      {assessment === "idle" && <>
        <p className="pw-muted">Start when you choose. Optional Checkpoints don’t affect credit.</p>
        <button type="button" onClick={startAssessment}>Start final assessment</button>
      </>}
      {assessment === "question" && <form onSubmit={(event) => {
        event.preventDefault();
        if (answer === null) return;
        if (answer === pilot.assessment[item].correct) {
          focusAssessment.current = true;
          setAssessment("complete");
          setStatus("Sample check passed. This prototype does not record Lesson credit.");
        } else {
          setFeedback("Not quite. You can try again or ask the Tutor for help. No penalty.");
          setStatus("Sample answer was not correct. Try again or ask for help.");
        }
      }}>
        <fieldset>
          <legend>{pilot.assessment[item].prompt}</legend>
          {pilot.assessment[item].options.map((option, index) => <label key={option}>
            <input type="radio" name="pw-answer" checked={answer === index} onChange={() => { setAnswer(index); setFeedback(""); }} /> {option}
          </label>)}
        </fieldset>
        <div className="pw-actions">
          <button type="submit" disabled={answer === null}>Check sample answer</button>
          <button type="button" onClick={helpWithItem}>Ask Tutor for help</button>
        </div>
        {feedback && <p className="pw-status">{feedback}</p>}
      </form>}
      {assessment === "practice" && <>
        <p>This question is now practice. The Tutor’s explanation is in the conversation.</p>
        {coached.length < pilot.assessment.length
          ? <button type="button" onClick={nextItem}>Try a different question</button>
          : <p className="pw-muted">No uncoached sample questions remain in this prototype.</p>}
      </>}
      {assessment === "complete" && <p className="pw-status">Sample check passed. This prototype does not record Lesson credit.</p>}
    </section>
  );

  function lessonHref(id: PilotLesson) {
    const query = new URLSearchParams({ variant });
    if (theme) query.set("theme", theme);
    if (standalone) {
      query.set("lesson", id);
      return "?" + query;
    }
    return "/topics/numbers-and-stats/" + id + "?" + query;
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    const url = new URL(window.location.href);
    url.searchParams.set("theme", next);
    window.history.replaceState(window.history.state, "", url);
    setTheme(next);
  }

  return (
    <div className="pw-preview">
      <PreviewHeader toggleTheme={toggleTheme}>{({ dismiss }) => <>
        <div className="pw-option-group">
          <h3>Lower card</h3>
          <div className="pw-variant-controls" onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            chooseVariant(event.key === "ArrowRight" ? 1 : -1);
          }}>
            <button className="button" type="button" aria-label="Previous lower card variant" onClick={() => chooseVariant(-1)}>←</button>
            <span>{variant} · {variants[position][1]}</span>
            <button className="button" type="button" aria-label="Next lower card variant" onClick={() => chooseVariant(1)}>→</button>
          </div>
        </div>
        <nav aria-label="Pilot Lessons" className="pw-option-group">
          <h3>Pilot Lessons</h3>
          {Object.entries(pilots).map(([id, entry]) => (
            <a key={id} href={lessonHref(id as PilotLesson)} aria-current={id === lesson ? "page" : undefined}>{entry.title}</a>
          ))}
        </nav>
        <div className="pw-option-group">
          <label htmlFor="pw-simulated-state">Widget state</label>
          <select id="pw-simulated-state" value={widget} onChange={(event) => selectState(event.target.value as WidgetState)}>
            {states.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select>
          <button className="button" type="button" aria-pressed={failNextReply} onClick={() => setFailNextReply(!failNextReply)}>
            Fail next Tutor reply
          </button>
          <button className="button" type="button" disabled={turnError} onClick={() => { playExchange(); dismiss(); }}>Play sample exchange</button>
        </div>
      </>}</PreviewHeader>
      <main id="main-content" tabIndex={-1}>
        <div className="page-shell pw-shell">
          <div className="pw">
            <header className="pw-heading">
              <div className="pw-heading-meta">
                {breadcrumbs}
                <p className="pw-eyebrow">{pilot.position}</p>
                <a className="pw-jump-start" href="#pw-widget-title">Jump to Widgets ↓</a>
              </div>
              <h1>{pilot.title}</h1>
            </header>

            <div className="pw-grid">
              <section className="pw-tutor pw-card" aria-labelledby="pw-tutor-title">
                <header className="pw-card-head">
                  <h2 id="pw-tutor-title" tabIndex={-1}>Tutor</h2>
                </header>
                <div className="pw-transcript" role="region" aria-label="Tutor conversation" tabIndex={0} ref={transcript}>
                  <article className="pw-message" data-speaker="tutor">
                    <p className="pw-eyebrow">Tutor</p>
                    {pilot.introduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </article>
                  <details className="pw-support">
                    <summary>Optional Checkpoint</summary>
                    <p>{pilot.checkpoint.prompt}</p>
                    <details><summary>See an explanation</summary><p>{pilot.checkpoint.feedback}</p></details>
                  </details>
                  {messages.map((message, index) => <article className="pw-message" data-speaker={message.speaker === "Tutor" ? "tutor" : "learner"} key={index}>
                    <p className="pw-eyebrow">{message.speaker}</p>
                    <p>{message.text}</p>
                  </article>)}
                  {variant !== "C" && assessmentCard}
                </div>
                <form className="pw-composer" onSubmit={send}>
                  {turnError && <div className="pw-actions">
                    <span className="pw-status">The sample reply failed. Your message is still here.</span>
                    <button type="button" onClick={() => {
                      setTurnError(false);
                      append({ speaker: "Tutor", text: pilot.reply });
                      setStatus("Simulated reply retried. Widget and assessment unchanged.");
                      composer.current?.focus();
                    }}>Retry Tutor reply</button>
                  </div>}
                  <label htmlFor="pw-draft">Message the Tutor</label>
                  <div className="pw-composer-row">
                    <input id="pw-draft" ref={composer} type="text" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about this Lesson…" />
                    <button type="submit" aria-disabled={turnError || undefined}>Send</button>
                  </div>
                </form>
              </section>

              <section className="pw-widget-pane" aria-label="Widget workspace" tabIndex={0}>
                <section className="pw-card pw-primary" aria-labelledby="pw-widget-title">
                  <header className="pw-card-head">
                    <h2 id="pw-widget-title" tabIndex={-1} ref={widgetHeading}>{pilot.widgetName}</h2>
                    <div className="pw-pane-jumps">
                      <a href="#pw-supporting-card" aria-label={"Jump to " + variants[position][1]}>Lower card ↓</a>
                      <a className="pw-jump-mobile" href="#pw-draft">Back to Tutor</a>
                    </div>
                  </header>
                  <div className="pw-card-body" aria-busy={widget === "loading"}>
                    {confirmed && <>
                      <p className="pw-muted">{pilot.widgetHint}</p>
                      {widget === "refresh-error" &&
                        <p className="pw-status" data-tone="error">Couldn’t update the Widget. Showing the last confirmed view.</p>}
                      <div className="pw-actions pw-widget-actions">
                        <div className="pw-widget-choice">
                          <label htmlFor="pw-widget-view">View</label>
                          <select id="pw-widget-view" value={viewIndex} disabled={widget !== "active"} onChange={(event) => {
                            const index = Number(event.target.value);
                            setView(index);
                            setStatus(pilot.views[index].label + " selected.");
                          }}>
                            {pilot.views.map(({ label }, index) => <option value={index} key={label}>{label}</option>)}
                          </select>
                        </div>
                        {variant === "B" && widget === "active" && <button type="button" onClick={() => {
                          setPinned(viewIndex);
                          setStatus(view.label + " pinned below.");
                        }}>Pin this view</button>}
                      </div>
                      <div className="pw-readout"><strong>{view.readout}</strong><span>{view.qualifier}</span></div>
                      <dl className="pw-facts">{view.details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                      <p>{view.explanation}</p>
                    </>}
                    {widget === "empty" && <>
                      <p className="pw-muted">No Widget is open. You can keep talking to the Tutor, or try the example when useful.</p>
                      <button type="button" onClick={retryWidget}>Open example Widget</button>
                    </>}
                    {widget === "loading" && <>
                      <p className="pw-status">Opening the Widget…</p>
                      {!loadingWithPrevious && <div className="pw-skeleton" aria-hidden="true"></div>}
                    </>}
                    {widget === "error" && <p className="pw-status" data-tone="error">The Widget didn’t open. You can keep using the Tutor.</p>}
                    {(widget === "error" || widget === "refresh-error") &&
                      <button type="button" onClick={retryWidget}>Retry Widget</button>}
                  </div>
                </section>

                <section id="pw-supporting-card" tabIndex={-1} className="pw-card pw-lower" aria-label={variants[position][1]}>
                  <div className="pw-card-body">
                    {variant === "A" && <VariantA source={pilot.source} />}
                    {variant === "B" && <VariantB view={pinned === null ? null : pilot.views[pinned]} onClear={(event) => {
                      const stableTarget = event.currentTarget.closest(".pw-lower")?.querySelector<HTMLElement>("h3");
                      stableTarget?.focus();
                      setPinned(null);
                      setStatus("Pinned view cleared.");
                    }} />}
                    {variant === "C" && <VariantC>{assessmentCard}</VariantC>}
                    <div className="pw-pane-jumps pw-return"><a href="#pw-draft">Back to Tutor composer</a></div>
                  </div>
                </section>
              </section>
            </div>
            <p className="pw-sr" role="status">{status}</p>
          </div>
        </div>
      </main>
    </div>
  );
}

type Pilot = (typeof pilots)[PilotLesson];

function VariantA({ source }: { source: Pilot["source"] }) {
  return <section className="pw-support pw-evidence">
    <p className="pw-eyebrow">Filing desk</p>
    <h3>Source for this Lesson</h3>
    <p>{source.context}</p>
    <a href={source.href} target="_blank" rel="noreferrer">{source.title} <span className="pw-muted">(opens in a new tab)</span></a>
  </section>;
}

function VariantB({ view, onClear }: {
  view: Pilot["views"][number] | null;
  onClear: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return <section className="pw-support pw-snapshot">
    <h3 tabIndex={-1}>Pinned comparison</h3>
    {!view ? <p className="pw-muted">Nothing pinned. Pin a Widget view to keep it here while you explore another.</p> : <>
      <p className="pw-eyebrow">Pinned view · {view.label}</p>
      <div className="pw-readout"><strong>{view.readout}</strong><span>{view.qualifier}</span></div>
      <p>{view.explanation}</p>
      <button type="button" onClick={onClear}>Clear pinned view</button>
    </>}
  </section>;
}

function VariantC({ children }: { children: ReactNode }) {
  return <div className="pw-assessment-dock"><p className="pw-eyebrow">Lesson assessment</p>{children}</div>;
}
