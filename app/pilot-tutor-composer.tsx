"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { QuestionContext } from "@/lib/pilot/workbench-state";
import { TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from "@/lib/tutor/corpus";
import { MAX_HISTORY_QUESTION_CHARS } from "@/lib/tutor/history";
import {
  initialTutorState,
  retryPending,
  submitQuestion,
  turnFailed,
  turnSucceeded,
  tutorRequestBody,
  type ConfirmedTurn,
  type TutorClientState,
  type TutorRequest,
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

/** Lesson-owned conversation state is shared by the transcript and anchored composer.
 * Each question carries what the Widget panes show at the moment it is sent. */
export function usePilotTutorConversation(workspace?: QuestionContext, lessonId: string = TUTOR_LESSON_ID, onCompleted?: (payload: Extract<TutorTurnResult,{status:"completed"}>, request: TutorRequest) => void) {
  const [state, setState] = useState<TutorClientState>(initialTutorState);

  const coaching = useRef<(() => void) | undefined>(undefined);
  const inFlight = useRef(false);

  async function send(request: TutorRequest) {
    inFlight.current = true;
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tutorRequestBody(lessonId, request)),
      });
      const payload = (await response.json()) as TutorTurnResult;
      if (response.ok && payload.status === "completed" && typeof payload.answer === "string" && payload.answer.trim() && Array.isArray(payload.citations)) {
        onCompleted?.(payload, request);
        coaching.current?.();
        coaching.current = undefined;
        setState((prev) =>
          turnSucceeded(prev, { question: request.question, answer: payload.answer, citations: payload.citations, turnId: payload.evidence?.turnId }),
        );
      } else if (response.ok && payload.status === "no_evidence" && payload.message) {
        if (coaching.current) {
          setState((prev) => turnFailed(prev, "No completed coaching reply. Your question is kept for retry."));
        } else {
          setState((prev) => turnSucceeded(prev, { question: request.question, answer: payload.message, citations: [] }));
        }
      } else {
        setState((prev) => turnFailed(prev, FAILURE_NOTICE[payload.status] ?? FAILURE_NOTICE.tutor_unavailable));
      }
    } catch {
      setState((prev) => turnFailed(prev, FAILURE_NOTICE.tutor_unavailable));
    } finally {
      inFlight.current = false;
    }
  }

  function submit(question: string, onCompletedCoaching?: () => void): boolean {
    if (inFlight.current || !question.trim()) return false;
    coaching.current = onCompletedCoaching;
    const { state: next, requestToSend } = submitQuestion(state, question, workspace);
    setState(next);
    void send(requestToSend);
    return true;
  }

  function retry() {
    if (inFlight.current) return;
    const { state: next, requestToSend } = retryPending(state);
    if (!requestToSend) return;
    setState(next);
    void send(requestToSend);
  }

  return { state, submit, retry, lessonId };
}

type TutorConversation = ReturnType<typeof usePilotTutorConversation>;

/** The pane that scrolls `element`, or null when only the page does (the stacked layout). */
function paneScroller(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if ((overflowY === "auto" || overflowY === "scroll") && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return null;
}

/** Scroll the Tutor pane, never the page, so a reply's message shows from its start and,
 * when it fits, to its end, unless the question it answers was out of view below. */
function revealReply(article: HTMLElement) {
  const scroller = paneScroller(article);
  if (!scroller) return;
  const view = scroller.getBoundingClientRect();
  const box = article.getBoundingClientRect();
  if (box.top >= view.bottom) return;
  const by = Math.min(box.bottom - view.bottom, box.top - view.top);
  if (by > 0) scroller.scrollBy({ top: by, behavior: "instant" });
}

/** Transcript is part of the existing Tutor body; no extra scroll area or focus stop.
 * `marker` shows beside a Tutor message's label what it did to the Widget panes, and
 * `belowAnswer` adds what the learner can answer under it, such as a close question. */
export function PilotTutorTranscript({ state, marker, belowAnswer }: {
  state: TutorClientState;
  marker?: (turn: ConfirmedTurn) => ReactNode;
  belowAnswer?: (turn: ConfirmedTurn) => ReactNode;
}) {
  const pendingRef = useRef<HTMLElement>(null);
  const turnsRef = useRef<HTMLDivElement>(null);
  const answered = useRef(state.confirmed.length);

  // Reveal an explicit send or retry, without moving focus.
  useEffect(() => {
    if (state.sending) pendingRef.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }, [state.sending]);

  // A reply replaces the pending turn in place. When it lands, the start of the new
  // message, and anything to answer under it, is brought into view inside the Tutor
  // pane, before a Widget pane grows out of its marker. Neither focus nor the page
  // moves, and a learner who scrolled up to read earlier messages is left there.
  useLayoutEffect(() => {
    const count = state.confirmed.length;
    const landed = count > answered.current;
    answered.current = count;
    const article = turnsRef.current?.children[count - 1];
    if (landed && article instanceof HTMLElement) revealReply(article);
  }, [state.confirmed.length]);

  return (
    <div ref={turnsRef} className={styles.turns} role="log" aria-label="Tutor conversation">
      {state.confirmed.map((turn, index) => {
        const mark = marker?.(turn);
        return (
          <article key={index} className={workbench.tutorTurn}>
            <p className={styles.question}>You · {turn.question}</p>
            <p className={workbench.speaker}>Tutor{mark ? <>{" "}{mark}</> : null}</p>
            <p className={styles.answer}>{turn.answer}</p>
            {turn.citations.map((citation) => (
              <p key={citation.passageId} className={styles.citation}>
                Source:{" "}
                <a href={citation.filingUrl} target="_blank" rel="noreferrer">
                  {citation.label}
                </a>
                <span className={styles.sourceMeta}>{citation.period} · {citation.scope} · {citation.units}</span>
              </p>
            ))}
            {belowAnswer?.(turn)}
          </article>
        );
      })}
      {state.pending && (
        <article key={state.confirmed.length} ref={pendingRef} className={workbench.tutorTurn}>
          <p className={styles.question}>You · {state.pending.question}</p>
          <p className={workbench.metaLine}>
            {state.sending ? "Asking the Tutor…" : "Not answered yet — your question is kept for retry."}
          </p>
        </article>
      )}
    </div>
  );
}

/** Only the input, draft and retry controls live in the anchored composer rail. */
export default function PilotTutorComposer({ state, submit, retry, lessonId }: TutorConversation) {
  const [draft, setDraft] = useState("");
  const questionId = useId();
  const hintId = `${questionId}-hint`;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // The sent text is visible in the pending turn. A newer draft is never
    // changed by a late response, and retry uses the captured request.
    if (submit(draft)) setDraft("");
  }

  return (
    <div className={styles.composer}>
      <p id={hintId} className={styles.hint}>Ask follow-ups in your own words. Optional Checkpoints do not count toward completion.</p>
      {state.notice && (
        <div className={styles.notice} role="alert">
          <span>{state.notice}</span>
          {state.pending && (
            <button type="button" className={styles.ask} onClick={retry}>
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
          aria-describedby={hintId}
          className={styles.input}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={state.pending ? "Draft your next question…" : lessonId === TUTOR_LESSON2_ID ? "Ask about sales, payment or merchandise cost…" : "Ask about Trent’s accounts — e.g. What stock did Trent hold on 31 March?"}
          maxLength={MAX_HISTORY_QUESTION_CHARS}
          required
          rows={2}
        />
        {/* Unavailable while the Tutor answers or the draft is empty, but never `disabled`:
            a disabled button drops the keyboard focus it holds to the page. */}
        <button
          type="submit"
          className={styles.ask}
          aria-disabled={state.sending || !draft.trim()}
          onClick={(event) => {
            if (state.sending || !draft.trim()) event.preventDefault();
          }}
        >
          {state.notice && state.pending ? "Ask new question" : "Ask Tutor"}
        </button>
      </form>
    </div>
  );
}
