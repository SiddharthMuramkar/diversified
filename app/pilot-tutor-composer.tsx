"use client";

import { useState, type FormEvent } from "react";
import { TUTOR_LESSON_ID } from "@/lib/tutor/corpus";
import {
  initialTutorState,
  retryPending,
  submitQuestion,
  turnFailed,
  turnSucceeded,
  type TutorClientState,
} from "@/lib/tutor/client-state";
import workbench from "./pilot-workbench.module.css";
import styles from "./pilot-tutor.module.css";

type TutorResponse =
  | { status: "completed"; answer: string; citations: { passageId: string; filingUrl: string; label: string }[] }
  | { status: "no_evidence"; message: string }
  | { status: string; message?: string; reason?: string };

const FAILURE_NOTICE: Record<string, string> = {
  sign_in_required: "Sign in to ask the live Tutor. Your message is kept here — retry after signing in.",
  quota_exhausted: "The live Tutor is paused: the question budget is used up. Your message is kept — retry later. Reading, Widgets and the assessment still work.",
  retrieval_unavailable: "The Tutor could not search the filing notes. Your message is kept — please retry.",
  incomplete_response: "The Tutor reply did not complete. Your message is kept — please retry.",
  citation_invalid: "The Tutor reply could not be tied to the filing. Your message is kept — please retry.",
  tutor_unavailable: "The live Tutor is unavailable. Your message is kept — please retry.",
};

/** Live Tutor composer for Lesson 1. Confirmed turns live in memory only. */
export default function PilotTutorComposer({
  widgetInputs,
}: {
  widgetInputs?: { statement: string; compareYears: boolean };
}) {
  const [state, setState] = useState<TutorClientState>(initialTutorState);
  const [draft, setDraft] = useState("");

  async function send(question: string) {
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: TUTOR_LESSON_ID, question, widgetInputs }),
      });
      const payload = (await response.json()) as TutorResponse;
      if (payload.status === "completed" && "answer" in payload) {
        setState((prev) =>
          turnSucceeded(prev, { question, answer: payload.answer, citations: payload.citations }),
        );
        setDraft("");
      } else if (payload.status === "no_evidence" && "message" in payload && payload.message) {
        setState((prev) => turnSucceeded(prev, { question, answer: payload.message as string, citations: [] }));
        setDraft("");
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
    const { state: next, questionToSend } = submitQuestion(state, draft);
    setState(next);
    void send(questionToSend);
  }

  function handleRetry() {
    const { state: next, questionToSend } = retryPending(state);
    if (!questionToSend) return;
    setState(next);
    void send(questionToSend);
  }

  return (
    <div className={styles.composer}>
      {state.confirmed.length > 0 && (
        <div className={styles.turns}>
          {state.confirmed.map((turn, index) => (
            <article key={index} className={workbench.tutorTurn}>
              <p className={styles.question}>You · {turn.question}</p>
              <p className={workbench.speaker}>Tutor</p>
              <p>{turn.answer}</p>
              {turn.citations.map((citation) => (
                <p key={citation.passageId} className={styles.citation}>
                  Source:{" "}
                  <a href={citation.filingUrl} target="_blank" rel="noreferrer">
                    {citation.label}
                  </a>
                </p>
              ))}
            </article>
          ))}
        </div>
      )}
      {state.pendingQuestion && state.sending && (
        <p className={workbench.metaLine} role="status">
          Asking the Tutor…
        </p>
      )}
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
      <form className={styles.row} onSubmit={handleSubmit}>
        <label className={workbench.visuallyHidden} htmlFor="tutor-question">
          Ask the Tutor about this Lesson
        </label>
        <textarea
          id="tutor-question"
          className={styles.input}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about Trent’s accounts — e.g. What stock did Trent hold on 31 March?"
          maxLength={1000}
          rows={2}
        />
        <button type="submit" className={styles.ask} disabled={state.sending || !draft.trim()}>
          Ask Tutor
        </button>
      </form>
    </div>
  );
}
