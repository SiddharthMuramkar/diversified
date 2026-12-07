"use client";

// Throwaway prototype (#42). The floating review bar: step through the fixture
// script, switch Lesson, theme and viewport, and tune the values the maintainer
// has to decide. It is drawn inverted so it never reads as part of the design.
import { useState } from "react";
import type { Step } from "./fixtures";
import type { Lesson } from "./model";
import { springPresets } from "./spring";
import { choiceFields, defaultTuning, formatValue, rangeFields, tuningReport, type RangeField, type Tuning } from "./tuning";

export const viewports = [
  ["window", "This window"],
  ["1512x860", "1512 × 860"],
  ["1728x1000", "1728 × 1000"],
  ["1280x650", "1280 × 650"],
  ["1280x600", "1280 × 600 (stacked)"],
  ["390x844", "390 × 844 (stacked)"],
] as const;

export type Measured = { header: number; viewport: string; layout: string; reduced: boolean; viewTransitions: boolean };

const groups: RangeField["group"][] = ["Frame", "Split", "Motion", "Pane chrome", "Fixture"];

export default function ReviewBar({
  lesson, steps, stepIndex, sending, onNext, onJump, onLesson, tuning, onTuning, theme, onTheme, viewport, onViewport, measured, stateLines,
}: {
  lesson: Lesson;
  steps: Step[];
  stepIndex: number;
  sending: boolean;
  onNext: () => void;
  onJump: (index: number) => void;
  onLesson: (lesson: Lesson) => void;
  tuning: Tuning;
  onTuning: (tuning: Tuning) => void;
  theme: "dark" | "light";
  onTheme: () => void;
  viewport: string;
  onViewport: (value: string) => void;
  measured: Measured;
  stateLines: string[];
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState<"steps" | "tuning" | null>(null);
  const [copied, setCopied] = useState(false);
  const step = steps[stepIndex];
  const report = tuningReport(tuning, measured);
  const toggle = (name: "steps" | "tuning") => setPanel((current) => (current === name ? null : name));

  if (collapsed) {
    return (
      <aside className="pp-review" data-collapsed="" aria-label="Prototype review controls">
        <button type="button" className="pp-review-button" onClick={() => setCollapsed(false)}>Review controls</button>
      </aside>
    );
  }

  return (
    <>
      {panel === "steps" && (
        <section className="pp-review-panel" data-side="start" aria-label="Fixture script">
          <header><h2>Fixture script</h2><button type="button" className="pp-review-button" onClick={() => setPanel(null)}>Done</button></header>
          <p>Choose a step to jump to the moment just before it. The script replays from the Saved notes you had when the page loaded.</p>
          <ol className="pp-review-steps">
            {steps.map((entry, index) => (
              <li key={index}>
                <button type="button" aria-current={index === stepIndex ? "step" : undefined} data-done={index < stepIndex || undefined} onClick={() => onJump(index)}>
                  <span>{index < stepIndex ? "✓" : index === stepIndex ? "▸" : "·"}</span>
                  <span>{index + 1}. {entry.title}</span>
                </button>
                {index === stepIndex && <p className="pp-review-step-hint">{entry.kind === "learner" ? entry.hint : `Sends “${entry.question}”`}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {panel === "tuning" && (
        <section className="pp-review-panel" data-side="end" aria-label="Tuning">
          <header><h2>Tuning</h2><button type="button" className="pp-review-button" onClick={() => setPanel(null)}>Done</button></header>
          <p>Changes apply at once and are kept in the URL. Changing a split resets the dividers to it.</p>
          {groups.map((group) => (
            <fieldset key={group}>
              <legend>{group}</legend>
              {rangeFields.filter((field) => field.group === group).map((field) => (
                <label key={field.key} className="pp-review-field">
                  <span>{field.label}</span>
                  <output>{formatValue(field, tuning[field.key])}</output>
                  <input
                    type="range" min={field.min} max={field.max} step={field.step} value={tuning[field.key]}
                    onChange={(event) => onTuning({ ...tuning, [field.key]: Number(event.currentTarget.value) })}
                  />
                  {field.property && <code>{field.property}</code>}
                  {(field.key === "openBounce" || field.key === "closeBounce") && (
                    <span className="pp-review-presets">
                      {springPresets.map((preset) => (
                        <button key={preset.label} type="button" className="pp-review-button" aria-pressed={tuning[field.key] === preset.bounce} onClick={() => onTuning({ ...tuning, [field.key]: preset.bounce })}>
                          {preset.label} {preset.bounce}
                        </button>
                      ))}
                    </span>
                  )}
                </label>
              ))}
              {group === "Motion" && choiceFields.map((field) => (
                <label key={field.key} className="pp-review-field">
                  <span>{field.label}</span>
                  <select value={tuning[field.key]} onChange={(event) => onTuning({ ...tuning, [field.key]: event.currentTarget.value })}>
                    {field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              ))}
            </fieldset>
          ))}
          <fieldset>
            <legend>Values to carry over</legend>
            <pre className="pp-review-report">{report}</pre>
            <span className="pp-review-presets">
              <button
                type="button" className="pp-review-button"
                onClick={() => {
                  void navigator.clipboard?.writeText(report).then(() => setCopied(true), () => setCopied(false));
                }}
              >
                {copied ? "Copied" : "Copy values"}
              </button>
              <button type="button" className="pp-review-button" onClick={() => onTuning({ ...defaultTuning })}>Reset to defaults</button>
            </span>
            {(tuning.siteBar < 2.75 || tuning.lessonBar < 2.75 || tuning.titleBar < 2.75 || tuning.hit < 2.75) && (
              <p>A bar or hit area under 2.75rem puts its targets below the project’s 2.75rem rule.</p>
            )}
          </fieldset>
          <fieldset>
            <legend>Workspace state</legend>
            <ul className="pp-review-state">{stateLines.map((line) => <li key={line}>{line}</li>)}</ul>
          </fieldset>
        </section>
      )}
      <aside className="pp-review" aria-label="Prototype review controls">
        <div className="pp-review-row">
          <div className="pp-review-group" role="group" aria-label="Pilot Lesson">
            <button type="button" className="pp-review-button" aria-pressed={lesson === "company-accounts"} title="What do a company’s accounts tell you?" onClick={() => onLesson("company-accounts")}>Lesson 1</button>
            <button type="button" className="pp-review-button" aria-pressed={lesson === "when-a-sale-counts"} title="When does a sale count?" onClick={() => onLesson("when-a-sale-counts")}>Lesson 2</button>
          </div>
          <button type="button" className="pp-review-button" aria-expanded={panel === "steps"} onClick={() => toggle("steps")}>
            {step ? `Step ${stepIndex + 1}/${steps.length}` : "Done"} ▾
          </button>
          <button
            type="button" className="pp-review-button pp-review-next" data-primary="" disabled={sending || !step} onClick={onNext}
            title={!step ? "Every step has played" : step.kind === "learner" ? `${step.hint} Or press this to have it done for you.` : `Sends “${step.question}” and plays the fixture Tutor reply.`}
          >
            <span>{sending ? "Tutor is answering…" : !step ? "Script finished" : `Next ▸ ${step.title}`}</span>
          </button>
          <button type="button" className="pp-review-button" onClick={() => onJump(0)}>Restart</button>
          <button type="button" className="pp-review-button" aria-expanded={panel === "tuning"} onClick={() => toggle("tuning")}>Tune ▾</button>
          <label className="pp-review-select">
            <span className="visually-hidden">Viewport</span>
            <select value={viewport} onChange={(event) => onViewport(event.currentTarget.value)}>
              {viewports.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" className="pp-review-button pp-review-theme" onClick={onTheme}>{theme === "dark" ? "Light" : "Dark"}</button>
          <span className="pp-review-meta" data-review-meta="">
            {measured.viewport.replaceAll(" ", "")} · {measured.layout === "stacked" ? "stacked · " : ""}header {measured.header}px{measured.reduced ? " · reduced motion" : ""}{tuning.engine === "css" || !measured.viewTransitions ? " · CSS fallback" : ""}
          </span>
          <button type="button" className="pp-review-button" aria-label="Hide review controls" title="Hide review controls" onClick={() => { setPanel(null); setCollapsed(true); }}>×</button>
        </div>
      </aside>
    </>
  );
}
