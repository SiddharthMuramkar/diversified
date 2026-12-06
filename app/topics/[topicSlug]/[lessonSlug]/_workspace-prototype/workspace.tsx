"use client";

// Throwaway Wayfinder review. Two Widget treatments on the same Lesson routes.
// A/B change presentation only; the previous walkthrough’s split is just a backdrop.
import { useEffect, useState, type ReactNode } from "react";
import { pilots, type PilotLesson } from "./fixtures";
import PreviewHeader from "./preview-header";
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

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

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

  return <div className="pw-preview" data-width={width}>
    <PreviewHeader toggleTheme={toggleTheme}>{() => <>
      <nav aria-label="Pilot Lessons" className="pw-option-group">
        <h3>Pilot Lessons</h3>
        {Object.entries(pilots).map(([id, entry]) => (
          <a key={id} href={lessonHref(id as PilotLesson)} aria-current={id === lesson ? "page" : undefined}>{entry.title}</a>
        ))}
      </nav>
      <div className="pw-option-group">
        <h3>Preview width</h3>
        <button className="button" type="button" aria-pressed={width === "narrow"} onClick={switchWidth}>Narrow preview · 390 px</button>
        <p>Compare the card at laptop width or in a narrow layout. The pane behavior is not under review here.</p>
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
              <header className="pw-card-head"><h2 id="pw-tutor-title" tabIndex={-1}>Tutor</h2></header>
              <div className="pw-transcript" role="region" aria-label="Example Tutor conversation" tabIndex={0}>
                <article className="pw-message" data-speaker="tutor">
                  <p className="pw-eyebrow">Tutor</p>
                  {pilot.introduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </article>
                <article className="pw-message" data-speaker="learner"><p className="pw-eyebrow">You</p><p>{pilot.learnerQuestion}</p></article>
                <article className="pw-message" data-speaker="tutor"><p className="pw-eyebrow">Tutor</p><p>{pilot.reply}</p></article>
              </div>
              <div className="pw-composer"><p className="pw-muted">Example conversation · Tutor chat is not part of this comparison.</p></div>
            </section>
            <section className="pw-widget-pane" aria-label="Widget workspace" tabIndex={0}>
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
              <div className="pw-pane-jumps pw-return"><a href="#pw-tutor-title">Back to Tutor ↑</a></div>
            </section>
          </div>
          <p className="pw-sr" role="status">{status}</p>
        </div>
      </div>
    </main>
    <section className="wv-review-bar" aria-label="Widget design prototype" onKeyDown={(event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      switchTreatment();
    }}>
      <button className="button" type="button" aria-label="Previous treatment" onClick={switchTreatment}>←</button>
      <div className="wv-review-title"><span>Widget design prototype</span><strong>{variant} · {treatments[variant]}</strong></div>
      <button className="button" type="button" aria-label="Next treatment" onClick={switchTreatment}>→</button>
    </section>
  </div>;
}
