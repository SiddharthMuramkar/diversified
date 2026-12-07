"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  BASELINE_RATE_BPS,
  CHECKPOINT_FUTURE_CASH_FLOW_PAISE,
  FUTURE_CASH_FLOW_PAISE,
  checkpointDirections,
  checkpointReasons,
  checkpointResultRates,
  formatRate,
  formatRupees,
  lessonObjective,
  lessonSteps,
  presentValueStepLabels,
  presentValuePaise,
  type CheckpointDirection,
  type CheckpointReason,
  type LessonStep,
} from "../lib/lesson";
import type { LessonWorkspaceProps } from "../lib/lesson-workspaces";
import SplitWorkspace from "./split-workspace";
import { useLessonProgress } from "./use-lesson-progress";
import LessonWidgets, { COMPARISON_TOGGLE_ID, COMPARISON_WIDGET_ID } from "./widgets";

function measureAfterPaint(name: string, start: number) {
  if (document.visibilityState !== "visible") return;
  requestAnimationFrame(() => requestAnimationFrame(() => performance.measure(name, { start })));
}

const statusText = {
  loading: "Loading your progress…",
  local: "Progress stays on this device",
  "memory-only": "Progress won’t be saved after you leave this page.",
};

// The written Lesson and its interactive Widgets, with progress kept in the browser.
export default function PresentValueWorkspace({ heading, topicLink, nextLessonHref }: LessonWorkspaceProps) {
  const lesson = useLessonProgress();
  const { progress, status } = lesson;
  const [comparison, setComparison] = useState<{ rateBps: number; token: string } | null>(null);
  const nextComparisonToken = useRef(0);
  const tutorScroll = useRef<HTMLDivElement>(null);

  function advance(next: LessonStep) {
    setComparison(null);
    if (tutorScroll.current) tutorScroll.current.scrollTop = 0;
    lesson.advance(next);
  }

  function toggleComparison() {
    if (comparison) {
      setComparison(null);
    } else {
      setComparison({ rateBps: lesson.getProgress().rateBps, token: String(++nextComparisonToken.current) });
    }
  }

  function closeComparison() {
    setComparison(null);
    document.getElementById(COMPARISON_TOGGLE_ID)?.focus();
  }

  return (
    <SplitWorkspace
      wideToken={comparison?.token ?? null}
      wideWidgetId={COMPARISON_WIDGET_ID}
      tutorScrollRef={tutorScroll}
      heading={heading}
      phases={(
        <ol className="phase-list" aria-label="Lesson steps">
          {presentValueStepLabels.map(({ id: step, name }) => {
            const index = lessonSteps.indexOf(step);
            const isCurrent = progress.step === step || (progress.completed && step === "checkpoint");
            return (
              <li key={step}>
                <span className="phase-item" data-complete={index < lessonSteps.indexOf(progress.step)} data-current={isCurrent} aria-current={isCurrent ? "step" : undefined}>
                  {name}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      tutor={(
        <div className="lesson-content" aria-busy={status === "loading"}>
          <AuthoredStep key={progress.step} lesson={lesson} advance={advance} />
          {progress.completed && nextLessonHref && status !== "loading" && (
            <Link className="button primary" href={nextLessonHref}>Next Lesson</Link>
          )}
          <p className="save-status" aria-live={status === "memory-only" ? "polite" : "off"}>
            {statusText[status]}
          </p>
        </div>
      )}
    >
      <LessonWidgets
        topicLink={topicLink}
        rateBps={progress.rateBps}
        changeRate={(rateBps) => {
          if (rateBps === lesson.getProgress().rateBps) return;
          const start = performance.now();
          lesson.changeRate(rateBps);
          if (rateBps === lesson.getProgress().rateBps) measureAfterPaint("diversify:rate-to-paint", start);
        }}
        comparisonRate={comparison?.rateBps}
        toggleComparison={status !== "loading" && progress.step !== "checkpoint" ? toggleComparison : undefined}
        closeComparison={closeComparison}
      />
    </SplitWorkspace>
  );
}

function AuthoredStep({ lesson, advance }: { lesson: ReturnType<typeof useLessonProgress>; advance: (next: LessonStep) => void }) {
  const { progress, status } = lesson;
  const unavailable = status === "loading";
  const baseline = formatRate(BASELINE_RATE_BPS);
  const future = formatRupees(FUTURE_CASH_FLOW_PAISE);
  const value = formatRupees(presentValuePaise(FUTURE_CASH_FLOW_PAISE, BASELINE_RATE_BPS));

  switch (progress.step) {
    case "objective":
      return (
        <>
          <h2>What you’ll learn</h2>
          <p className="lesson-copy">{lessonObjective}</p>
          <button className="button" type="button" disabled={unavailable} onClick={() => advance("worked-example")}>See the worked example</button>
        </>
      );
    case "worked-example":
      return (
        <>
          <h2>Start with {value} today</h2>
          <p className="lesson-copy">At {baseline}, {value} grows to {future} over one year. Work backward by dividing {future} by 1.10. The answer is its present value.</p>
          <button className="button" type="button" disabled={unavailable} onClick={() => advance("experiment")}>Try the experiment</button>
        </>
      );
    case "experiment":
      return (
        <>
          <h2>Change the rate</h2>
          <p className="lesson-copy">Move the discount rate from {baseline} to 20%. Which amount changes, the value today or the payment next year? Use the comparison in the Workspace to see both rates side by side.</p>
          <button className="button" type="button" disabled={unavailable} onClick={() => advance("checkpoint")}>Try a fresh example</button>
        </>
      );
    case "checkpoint":
      return <Checkpoint lesson={lesson} />;
    case "review": {
      const [start, end] = checkpointResultRates;
      const payment = CHECKPOINT_FUTURE_CASH_FLOW_PAISE;
      return (
        <>
          <h2>Lesson complete</h2>
          <p className="lesson-copy">At {formatRate(start)}, {formatRupees(payment)} next year is worth {formatRupees(presentValuePaise(payment, start))} today. At {formatRate(end)}, it’s worth {formatRupees(presentValuePaise(payment, end))}. At the higher rate, less money today grows to the same payment.</p>
        </>
      );
    }
  }
}

function Checkpoint({ lesson }: { lesson: ReturnType<typeof useLessonProgress> }) {
  const [direction, setDirection] = useState<CheckpointDirection | null>(null);
  const [reason, setReason] = useState<CheckpointReason | null>(null);
  const [start, end] = checkpointResultRates;

  return (
    <>
      <h2>Make a prediction</h2>
      <p className="lesson-copy">You’ll receive {formatRupees(CHECKPOINT_FUTURE_CASH_FLOW_PAISE)} in one year. The discount rate rises from {formatRate(start)} to {formatRate(end)}. What happens to its value today, and why?</p>
      <form className="checkpoint" onSubmit={(event) => {
        event.preventDefault();
        if (direction && reason) lesson.submitCheckpoint(direction, reason);
      }}>
        <fieldset>
          <legend>What changes?</legend>
          {checkpointDirections.map(({ id, label }) => (
            <label className="answer-option" key={id}>
              <input type="radio" name="direction" value={id} checked={direction === id} onChange={() => setDirection(id)} required />{label}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Why?</legend>
          {checkpointReasons.map(({ id, label }) => (
            <label className="answer-option" key={id}>
              <input type="radio" name="reason" value={id} checked={reason === id} onChange={() => setReason(id)} required />{label}
            </label>
          ))}
        </fieldset>
        {lesson.progress.hint && (
          <p className="checkpoint-feedback" data-tone="warn" role="status">
            <span aria-hidden="true">!</span>
            <span>{lesson.progress.hint}</span>
          </p>
        )}
        <button className="button primary" type="submit" disabled={!direction || !reason || lesson.status === "loading"}>
          Check my answer
        </button>
      </form>
    </>
  );
}
