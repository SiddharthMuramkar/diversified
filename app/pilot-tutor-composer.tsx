"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { StatementWidgetInputs } from "@/lib/pilot/statement-widget";
import { TUTOR_LESSON_ID } from "@/lib/tutor/corpus";
import { MAX_HISTORY_QUESTION_CHARS } from "@/lib/tutor/history";
import {
  initialTutorState,
  retryPending,
  submitQuestion,
  turnFailed,
  turnSucceeded,
  type TutorClientState,
  type TutorRequestContext,
} from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import workbench from "./pilot-workbench.module.css";
import styles from "./pilot-tutor.module.css";

const FAILURE_NOTICE: Record<string, string> = {
  sign_in_required: "Sign in to ask the live Tutor. Your message is kept while this Lesson stays open; signing in or reloading starts a fresh conversation.",
  quota_exhausted: "The live Tutor is paused: the question budget is used up. Your message is kept — retry later. Reading, Widgets and the assessment still work.",
  retrieval_unavailable: "The Tutor could not search the filing notes. Your message is kept — please retry.",
  incomplete_response: "The Tutor reply did not complete. Your message is kept — please retry.",
  citation_invalid: "The Tutor reply could not be tied to the filing. Your message is kept — please retry.",
  tutor_unavailable: "The live Tutor is unavailable. Your message is kept — please retry.",
  invalid_request: "The Tutor could not accept this question. Retry it or ask a shorter question.",
};

/** Live Tutor composer for Lesson 1. Confirmed turns live in memory only. */
export default function PilotTutorComposer({
  widgetInputs,
}: {
  widgetInputs?: StatementWidgetInputs;
}) {
  const [state, setState] = useState<TutorClientState>(initialTutorState);
  const [draft, setDraft] = useState("");
  const questionId = useId();
  const logRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<HTMLElement>(null);

  // Reveal the pending question on an explicit send or retry, never move focus.
  // A later reply replaces it in place so a learner reading older turns stays there.
  useEffect(() => {
    if (state.sending && pendingRef.current && logRef.current) {
      logRef.current.scrollTop = pendingRef.current.offsetTop;
    }
  }, [state.sending]);

  async function send(question: string, context: TutorRequestContext) {
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: TUTOR_LESSON_ID, question, ...context }),
      });
      const payload = (await response.json()) as TutorTurnResult;
      if (response.ok && payload.status === "completed" && payload.answer && Array.isArray(payload.citations)) {
        setState((prev) =>
          turnSucceeded(prev, { question, answer: payload.answer, citations: payload.citations }),
        );
      } else if (response.ok && payload.status === "no_evidence" && payload.message) {
        setState((prev) => turnSucceeded(prev, { question, answer: payload.message, citations: [] }));
      } else {
        setState((prev) => turnFailed(prev, FAILURE_NOTICE[payload.status] ?? FAILURE_NOTICE.tutor_unavailable));
      }
    } catch {
      setState((prev) => turnFailed(prev, FAILURE_NOTICE.tutor_unavailable));
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (state.sending || !draft.trim()) return;
    const { state: next, questionToSend, contextToSend } = submitQuestion(state, draft, widgetInputs);
    setState(next);
    // The sent text is visible in the pending turn. The draft may now be used
    // for the next question and must not be changed by a late response.
    setDraft("");
    void send(questionToSend, contextToSend);
  }

  function handleRetry() {
    const { state: next, questionToSend, contextToSend } = retryPending(state);
    if (questionToSend === null) return;
    setState(next);
    void send(questionToSend, contextToSend);
  }

  return (
    <div className={styles.composer}>
      <p className={styles.hint}>Ask follow-ups in your own words. Optional Checkpoints do not count toward completion.</p>
      <div
        ref={logRef}
        className={styles.turns}
        role="log"
        aria-label="Tutor conversation"
        tabIndex={state.confirmed.length > 0 || state.pendingQuestion ? 0 : undefined}
      >
        {state.confirmed.map((turn, index) => (
          <article key={index} className={workbench.tutorTurn}>
            <p className={styles.question}>You · {turn.question}</p>
            <p className={workbench.speaker}>Tutor</p>
            <p className={styles.answer}>{turn.answer}</p>
            {turn.citations.map((citation) => (
              <p key={citation.passageId} className={styles.citation}>
                Source:{" "}
                <a href={citation.filingUrl} target="_blank" rel="noreferrer">
                  {citation.label}
                </a>
                {citation.period && citation.scope && citation.units && (
                  <span className={styles.sourceMeta}>{citation.period} · {citation.scope} · {citation.units}</span>
                )}
              </p>
            ))}
          </article>
        ))}
        {state.pendingQuestion && (
          <article ref={pendingRef} className={workbench.tutorTurn}>
            <p className={styles.question}>You · {state.pendingQuestion}</p>
            <p className={workbench.metaLine}>
              {state.sending ? "Asking the Tutor…" : "Not answered yet — your question is kept for retry."}
            </p>
          </article>
        )}
      </div>
      {state.notice && (
        <div className={styles.notice} role="alert">
          <span>{state.notice}</span>
          {state.pendingQuestion && (
            <button type="button" className={styles.ask} onClick={handleRetry}>
              Retry same question
            </button>
          )}
        </div>
      )}
      <form className={styles.row} method="post" action="/api/tutor" onSubmit={handleSubmit}>
        <label className={workbench.visuallyHidden} htmlFor={questionId}>
          Ask the Tutor about this Lesson
        </label>
        <textarea
          id={questionId}
          name="question"
          className={styles.input}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={state.pendingQuestion ? "Draft your next question…" : "Ask about Trent’s accounts — e.g. What stock did Trent hold on 31 March?"}
          maxLength={MAX_HISTORY_QUESTION_CHARS}
          required
          rows={2}
        />
        <button type="submit" className={styles.ask} disabled={state.sending || !draft.trim()}>
          {state.notice && state.pendingQuestion ? "Ask new question" : "Ask Tutor"}
        </button>
      </form>
    </div>
  );
}
