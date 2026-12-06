"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  BASELINE_RATE_BPS,
  CHECKPOINT_FUTURE_CASH_FLOW_PAISE,
  FUTURE_CASH_FLOW_PAISE,
  LESSON_VERSION,
  checkpointDirections,
  checkpointReasons,
  checkpointResultRates,
  formatRate,
  formatRupees,
  lessonDefinition,
  lessonSteps,
  presentValueStepLabels,
  presentValuePaise,
  type CheckpointDirection,
  type CheckpointReason,
  type LessonStep,
} from "../lib/lesson";
import type { LessonWorkspaceProps } from "../lib/lesson-workspaces";
import { reportProgressSaving } from "./_frame/progress-saving";
import SplitWorkspace from "./split-workspace";
import { useLessonProgress } from "./use-lesson-progress";
import LessonWidgets, { COMPARISON_WIDGET_ID, comparisonSchema, type Comparison } from "./widgets";

const tutorEvent = z.discriminatedUnion("type", [
  z.object({ questionId: z.string(), type: z.literal("text"), text: z.string() }),
  comparisonSchema.extend({ questionId: z.string(), type: z.literal("comparison") }),
  z.object({ questionId: z.string(), type: z.literal("sources"), sourceIds: z.array(z.enum(["discounting", "simple-cash-flows"])) }),
  z.object({ questionId: z.string(), type: z.literal("done"), fallback: z.boolean() }),
]);

type TutorTurn = {
  id: string;
  question: string;
  text: string;
  comparison?: Comparison;
  finished?: boolean;
  error?: string;
  fallback?: boolean;
};

const tutorError = z.object({ error: z.string().min(1).max(250) });

function measureAfterPaint(name: string, start: number) {
  if (document.visibilityState !== "visible") return;
  requestAnimationFrame(() => requestAnimationFrame(() => performance.measure(name, { start })));
}

// The present-value Lesson: its Tutor pane, its Widgets and its saved
// progress. It is wired to this one Lesson. The Lesson page picks it by
// Lesson id.
export default function PresentValueWorkspace({ authenticated, authEnabled, signInPath, heading, topicLink, nextLessonHref }: LessonWorkspaceProps) {
  const lesson = useLessonProgress(authenticated);
  const { progress, status } = lesson;
  const [selectedComparison, setSelectedComparison] = useState<string | null>(null);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [question, setQuestion] = useState("");
  const [streaming, setStreaming] = useState(false);
  const questionInFlight = useRef(false);
  const tutorScroll = useRef<HTMLDivElement>(null);
  const followReply = useRef(false);
  const canAsk = authenticated || !authEnabled;
  const comparison = turns.find((turn) => turn.id === selectedComparison)?.comparison;

  // The "Sign out" button lives in the site frame and waits for a save to end.
  useEffect(() => {
    reportProgressSaving(status === "saving");
    return () => reportProgressSaving(false);
  }, [status]);

  useEffect(() => {
    const pane = tutorScroll.current;
    if (pane && followReply.current) pane.scrollTop = pane.scrollHeight;
  }, [turns]);

  function updateTurn(id: string, update: (turn: TutorTurn) => TutorTurn) {
    setTurns((previous) => previous.map((turn) => turn.id === id ? update(turn) : turn));
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!canAsk || questionInFlight.current || status === "loading" || !text) return;

    const start = performance.now();
    const id = crypto.randomUUID();
    const { step, rateBps } = lesson.getProgress();
    questionInFlight.current = true;
    followReply.current = true;
    setQuestion("");
    setStreaming(true);
    setTurns((previous) => [...previous, { id, question: text, text: "" }]);

    let finished = false;
    let firstText = true;
    let firstComparison = true;

    function accept(line: string) {
      if (!line.trim()) return;
      const result = tutorEvent.safeParse(JSON.parse(line));
      if (!result.success || result.data.questionId !== id || finished) return;
      const part = result.data;

      switch (part.type) {
        case "text":
          updateTurn(id, (turn) => ({ ...turn, text: turn.text + part.text }));
          if (firstText && /\p{L}/u.test(part.text)) {
            firstText = false;
            measureAfterPaint("diversify:tutor-first-text", start);
          }
          break;
        case "comparison":
          if (part.rateBps !== rateBps) return;
          updateTurn(id, (turn) => ({ ...turn, comparison: part }));
          if (lesson.getProgress().step === step) {
            setSelectedComparison(id);
            if (firstComparison) {
              firstComparison = false;
              measureAfterPaint("diversify:tutor-comparison", start);
            }
          }
          break;
        case "sources":
          // Part of the Tutor's event contract. Nothing is shown for it.
          break;
        case "done":
          finished = true;
          updateTurn(id, (turn) => ({ ...turn, finished: true, fallback: part.fallback }));
          break;
      }
    }

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: id, lessonVersion: LESSON_VERSION, step, rateBps, question: text }),
      });
      if (!response.ok) {
        const result = tutorError.safeParse(await response.json().catch(() => null));
        if (result.success) {
          updateTurn(id, (turn) => ({ ...turn, error: result.data.error }));
          if (response.status === 503) setQuestion((current) => current || text);
          return;
        }
        throw new Error("Tutor unavailable.");
      }
      if (!response.body) throw new Error("Tutor response was empty.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          pending += decoder.decode(value, { stream: true });
          const lines = pending.split("\n");
          pending = lines.pop() ?? "";
          for (const line of lines) accept(line);
        }
        accept(pending + decoder.decode());
      } finally {
        await reader.cancel();
      }

      if (!finished) throw new Error("Tutor stream interrupted.");
    } catch {
      updateTurn(id, (turn) => ({ ...turn, error: "The Tutor was interrupted. Send your question again to retry." }));
      setQuestion((current) => current || text);
    } finally {
      questionInFlight.current = false;
      setStreaming(false);
    }
  }

  function advance(next: LessonStep) {
    setSelectedComparison(null);
    followReply.current = false;
    if (tutorScroll.current) tutorScroll.current.scrollTop = 0;
    lesson.advance(next);
  }

  function closeComparison() {
    setSelectedComparison(null);
    document.getElementById(`comparison-toggle-${selectedComparison}`)?.focus();
  }

  return (
    <SplitWorkspace
      wideToken={selectedComparison}
      wideWidgetId={COMPARISON_WIDGET_ID}
      tutorScrollRef={tutorScroll}
      onTutorScroll={({ currentTarget: pane }) => {
        followReply.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 48;
      }}
      heading={(
        <>
          {heading}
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
        </>
      )}
      tutor={(
        <>
          <div className="lesson-content" aria-busy={status === "loading"}>
            <AuthoredStep key={progress.step} lesson={lesson} advance={advance} />
            {progress.completed && nextLessonHref && (status === "saved" || status === "local") && (
              <Link className="button" href={nextLessonHref}>Next Lesson</Link>
            )}
            <p className="save-status" aria-live={status === "error" || status === "conflict" ? "polite" : "off"}>
              {status === "loading" && "Loading your progress…"}
              {status === "local" && "Progress stays on this device"}
              {status === "saved" && "Progress saved"}
              {status === "saving" && "Saving progress…"}
              {status === "conflict" && "A newer saved version is available from another tab or device."}
              {status === "error" && "Progress could not be saved or loaded."}
            </p>
            {authenticated && (status === "conflict" || status === "error") && (
              <button className="button" type="button" onClick={lesson.retry}>{status === "conflict" ? "Load saved progress" : "Retry sync"}</button>
            )}
          </div>

          <div className="chat-log" aria-label="Tutor conversation">
            {turns.map((turn) => (
              <div className="chat-turn" key={turn.id}>
                <p className="chat-user">{turn.question}</p>
                <div className="chat-tutor">
                  <p className="eyebrow">{turn.fallback ? "From the Lesson" : "Tutor"}</p>
                  {turn.text && <p className="tutor-copy">{turn.text}</p>}
                  {!turn.finished && !turn.text && !turn.error && <p className="tutor-copy">Thinking…</p>}
                  {turn.error && <p className="tutor-notice" role="status">{turn.error}</p>}
                  {turn.comparison && (
                    <button
                      className="button"
                      id={`comparison-toggle-${turn.id}`}
                      type="button"
                      aria-expanded={selectedComparison === turn.id}
                      onClick={() => setSelectedComparison(selectedComparison === turn.id ? null : turn.id)}
                    >
                      {selectedComparison === turn.id ? "Hide comparison" : "Show comparison"}
                    </button>
                  )}
                  {selectedComparison === turn.id && (
                    <a className="comparison-jump" href={`#${COMPARISON_WIDGET_ID}`}>Jump to comparison</a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      composer={canAsk ? (
        <form className="composer" onSubmit={ask}>
          <label className="field-label" htmlFor="question">Ask about this Lesson</label>
          <div className="form-row">
            <input id="question" className="text-input" name="question" value={question} maxLength={600} onChange={(event) => setQuestion(event.currentTarget.value)} placeholder="Where did the money go?" />
            <button className="button primary" type="submit" disabled={!question.trim() || streaming || status === "loading"}>Send</button>
          </div>
          <p className="visually-hidden" role="status">{streaming ? "Tutor replying" : turns.at(-1)?.finished ? "Tutor reply ready" : ""}</p>
        </form>
      ) : (
        <div className="composer">
          <a className="button" href={signInPath}>Sign in to ask the Tutor</a>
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
        comparison={comparison}
        closeComparison={closeComparison}
      />
    </SplitWorkspace>
  );
}

function AuthoredStep({ lesson, advance }: { lesson: ReturnType<typeof useLessonProgress>; advance: (next: LessonStep) => void }) {
  const { progress, status, stepPending } = lesson;
  const unavailable = stepPending || status === "loading";
  const baseline = formatRate(BASELINE_RATE_BPS);
  const future = formatRupees(FUTURE_CASH_FLOW_PAISE);
  const value = formatRupees(presentValuePaise(FUTURE_CASH_FLOW_PAISE, BASELINE_RATE_BPS));

  switch (progress.step) {
    case "objective":
      return (
        <>
          <h2>What you’ll learn</h2>
          <p className="lesson-copy">{lessonDefinition.objective}</p>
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
          <p className="lesson-copy">Move the discount rate from {baseline} to 20%. Which amount changes, the value today or the payment next year? Ask the Tutor if the difference feels strange.</p>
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
        if (direction && reason) void lesson.submitCheckpoint(direction, reason);
      }}>
        <fieldset disabled={lesson.grading}>
          <legend>What changes?</legend>
          {checkpointDirections.map(({ id, label }) => (
            <label className="answer-option" key={id}>
              <input type="radio" name="direction" value={id} checked={direction === id} onChange={() => setDirection(id)} required />{label}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={lesson.grading}>
          <legend>Why?</legend>
          {checkpointReasons.map(({ id, label }) => (
            <label className="answer-option" key={id}>
              <input type="radio" name="reason" value={id} checked={reason === id} onChange={() => setReason(id)} required />{label}
            </label>
          ))}
        </fieldset>
        {lesson.progress.hint && <p className="checkpoint-feedback" role="status">{lesson.progress.hint}</p>}
        <button className="button" type="submit" disabled={!direction || !reason || lesson.grading || lesson.status === "loading" || lesson.status === "conflict"}>
          {lesson.grading ? "Checking…" : "Check my answer"}
        </button>
      </form>
    </>
  );
}
