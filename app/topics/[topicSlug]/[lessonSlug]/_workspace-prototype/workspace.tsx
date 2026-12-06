"use client";

// Throwaway Wayfinder review. Two Widget treatments on the same Lesson routes.
// A/B compare evidence order inside the approved always-visible workbench.
import { useState, type ReactNode } from "react";
import { pilots, type PilotLesson } from "./fixtures";
import PreviewHeader from "./preview-header";
import WorkbenchSplit from "./workbench-split";
import { LiveWidget, PinnedWidget, treatments, type Treatment } from "./widget-visuals";

type Theme = "light" | "dark";
type PreviewWidth = "narrow" | "auto";

export function isVariant(value: unknown): value is Treatment {
  return value === "A" || value === "B";
}

export default function WorkspacePrototype({
  lesson, initialVariant, initialTheme = "dark", initialWidth = "auto", breadcrumbs, standalone = false,
}: {
  lesson: PilotLesson; initialVariant: Treatment; initialTheme?: Theme; initialWidth?: PreviewWidth;
  breadcrumbs?: ReactNode; standalone?: boolean;
}) {
  const [variant, setVariant] = useState(initialVariant);
  const [theme, setTheme] = useState(initialTheme);
  const [width, setWidth] = useState(initialWidth);
  const [viewIndex, setView] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const pilot = pilots[lesson];

  function updateUrl(key: string, value: string) {
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    window.history.replaceState(window.history.state, "", url);
  }

  function switchTreatment() {
    const next = variant === "A" ? "B" : "A";
    setVariant(next);
    updateUrl("variant", next);
    setStatus(treatments[next] + " treatment selected. The live and pinned selections are unchanged.");
  }

  function switchWidth() {
    const next = width === "narrow" ? "auto" : "narrow";
    setWidth(next);
    updateUrl("width", next);
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    updateUrl("theme", next);
  }

  function lessonHref(id: PilotLesson) {
    const query = new URLSearchParams({ variant, theme, width });
    if (standalone) {
      query.set("lesson", id);
      return "?" + query;
    }
    return "/topics/numbers-and-stats/" + id + "?" + query;
  }

  return <div className="pw-preview" data-width={width} data-appearance={theme}>
    <PreviewHeader toggleTheme={toggleTheme} context={<>
      <p className="pw-position">{pilot.position} · Numbers and stats</p>
      <h1>{pilot.title}</h1>
    </>}>{() => <>
      <nav aria-label="Pilot Lessons" className="pw-option-group">
        <h3>Pilot Lessons</h3>
        {Object.entries(pilots).map(([id, entry]) => (
          <a key={id} href={lessonHref(id as PilotLesson)} aria-current={id === lesson ? "page" : undefined}>{entry.title}</a>
        ))}
      </nav>
      <div className="pw-option-group">
        <h3>Preview width</h3>
        <button className="button" type="button" aria-pressed={width === "narrow"} onClick={switchWidth}>Narrow preview · 390 px</button>
        <p>Preview the stacked layout at phone width. Narrow or short windows also stack automatically.</p>
      </div>
      {breadcrumbs && <div className="pw-option-group">{breadcrumbs}</div>}
    </>}</PreviewHeader>
    <main id="main-content" className="pw-main" tabIndex={-1}>
      <WorkbenchSplit narrow={width === "narrow"} tutor={
        <section className="pw-tutor pw-card" id="pw-tutor" aria-labelledby="pw-tutor-title">
          <header className="pw-card-head">
            <div className="pw-pane-name">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 3.5h11v7H7l-3 2v-2H2.5z" stroke="currentColor" strokeLinejoin="round"/><path d="M5.5 7h5" stroke="currentColor" strokeLinecap="round"/></svg>
              <h2 id="pw-tutor-title" tabIndex={-1}>Tutor</h2>
            </div>
            <a className="pw-jump-start" href="#pw-widget-title">Jump to Widgets ↓</a>
          </header>
          <div className="pw-transcript" role="region" aria-label="Example Tutor conversation" tabIndex={0}>
            <article className="pw-message" data-speaker="tutor">
              <p className="pw-eyebrow">Tutor</p>
              {pilot.introduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </article>
            <article className="pw-message" data-speaker="learner"><p className="pw-eyebrow">Learner</p><p>{pilot.learnerQuestion}</p></article>
            <article className="pw-message" data-speaker="tutor"><p className="pw-eyebrow">Tutor</p><p>{pilot.reply}</p></article>
          </div>
          <div className="pw-composer"><span aria-hidden="true">›</span><p>Example conversation · Tutor chat is not interactive in this preview.</p></div>
        </section>
      } widgets={
        <div className="pw-widget-pane">
          <LiveWidget lesson={lesson} index={viewIndex} treatment={variant} hasPin={pinned !== null} onSelect={(index) => {
            setView(index);
            const view = pilot.views[index];
            setStatus(view.label + " selected. " + view.readout + "; " + view.qualifier + ".");
          }} onPin={() => {
            setPinned(viewIndex);
            setStatus(pilot.views[viewIndex].label + " pinned below. The pinned view will not change when you change the live selection.");
          }} />
          <PinnedWidget lesson={lesson} index={pinned} treatment={variant} onClear={() => {
            document.getElementById("pw-supporting-title")?.focus();
            setPinned(null);
            setStatus("Pinned view cleared.");
          }} />
          <div className="pw-return"><a href="#pw-tutor-title">Back to Tutor ↑</a></div>
        </div>
      } />
      <p className="pw-sr" role="status">{status}</p>
    </main>
    <footer className="wv-review-bar" aria-label="Widget design prototype" onKeyDown={(event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      switchTreatment();
    }}>
      <div className="wv-review-controls">
        <button className="button quiet" type="button" aria-label="Previous treatment" onClick={switchTreatment}>←</button>
        <strong>{variant} · {treatments[variant]}</strong>
        <button className="button quiet" type="button" aria-label="Next treatment" onClick={switchTreatment}>→</button>
      </div>
      <small>Widget design · fixture preview</small>
    </footer>
  </div>;
}
