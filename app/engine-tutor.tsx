"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type RefObject, type UIEventHandler } from "react";
import { z } from "zod";
import type { WidgetInputs } from "@/lib/lesson-engine";
import { MAX_TUTOR_QUESTION_LENGTH } from "@/lib/tutor-protocol";

const tutorEvent = z.discriminatedUnion("type", [
  z.object({ questionId: z.string(), type: z.literal("text"), text: z.string() }),
  z.object({ questionId: z.string(), type: z.literal("done"), fallback: z.boolean() }),
]);
const tutorError = z.object({ error: z.string().min(1).max(250) });
const followDistance = 48;

type QuestionContext = {
  lessonId: string;
  version: number;
  ideaId: string;
  widgetValues: WidgetInputs;
};

type TutorTurn = {
  id: string;
  question: string;
  text: string;
  finished?: boolean;
  error?: string;
  fallback?: boolean;
};

function hasIndependentScroll(pane: HTMLDivElement) {
  return getComputedStyle(pane).overflowY === "auto";
}

function viewportBottom() {
  const viewport = window.visualViewport;
  return viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
}

export function useEngineTutor({
  scope, available, canAsk, signInPath, tutorScroll, questionContext,
}: {
  scope: string;
  available: boolean;
  canAsk: boolean;
  signInPath: string;
  tutorScroll: RefObject<HTMLDivElement | null>;
  questionContext: () => QuestionContext | null;
}) {
  const labelId = useId();
  const [conversation, setConversation] = useState<{ scope: string; question: string; turns: TutorTurn[] }>({
    scope, question: "", turns: [],
  });
  const request = useRef<AbortController | null>(null);
  const latestRequest = useRef<AbortController | null>(null);
  const followReply = useRef(false);
  const composerForm = useRef<HTMLFormElement>(null);
  // Reset the draft and conversation together when a Checkpoint opens a new Key idea.
  if (conversation.scope !== scope) setConversation({ scope, question: "", turns: [] });

  const { question, turns } = conversation;
  const lastTurn = turns.at(-1);
  const streaming = lastTurn && !lastTurn.finished && !lastTurn.error;

  useLayoutEffect(() => () => {
    request.current?.abort();
    request.current = null;
    latestRequest.current = null;
    followReply.current = false;
  }, [scope]);

  useLayoutEffect(() => {
    const pane = tutorScroll.current;
    if (!turns.length || !pane || !followReply.current) return;
    if (hasIndependentScroll(pane)) {
      pane.scrollTop = pane.scrollHeight;
    } else if (composerForm.current) {
      // Stacked panes scroll with the page. Keep the composer and latest text in reach.
      const delta = composerForm.current.getBoundingClientRect().bottom - viewportBottom();
      if (delta > 0) window.scrollBy({ top: delta, behavior: "instant" });
    }
  }, [tutorScroll, turns]);

  useEffect(() => {
    function onPageScroll() {
      const pane = tutorScroll.current;
      const form = composerForm.current;
      if (!pane || !form || hasIndependentScroll(pane)) return;
      const { bottom } = form.getBoundingClientRect();
      followReply.current = bottom > (window.visualViewport?.offsetTop ?? 0) && bottom - viewportBottom() < followDistance;
    }
    window.addEventListener("scroll", onPageScroll, { passive: true });
    return () => window.removeEventListener("scroll", onPageScroll);
  }, [tutorScroll]);

  const onTutorScroll: UIEventHandler<HTMLDivElement> = ({ currentTarget: pane }) => {
    followReply.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < followDistance;
  };

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!canAsk || !available || request.current || !text) return;
    const context = questionContext();
    if (!context) return;

    const questionId = crypto.randomUUID();
    const controller = new AbortController();
    const start = performance.now();
    request.current = controller;
    latestRequest.current = controller;
    followReply.current = true;
    setConversation((previous) => ({
      ...previous, question: "", turns: [...previous.turns, { id: questionId, question: text, text: "" }],
    }));

    function updateTurn(update: (turn: TutorTurn) => TutorTurn, retry = false) {
      if (controller.signal.aborted) return;
      setConversation((previous) => previous.scope === scope ? {
        ...previous,
        question: retry ? previous.question || text : previous.question,
        turns: previous.turns.map((turn) => turn.id === questionId ? update(turn) : turn),
      } : previous);
    }

    let finished = false;
    let firstText = true;
    function accept(line: string) {
      if (finished || controller.signal.aborted || request.current !== controller || !line.trim()) return;
      const result = tutorEvent.safeParse(JSON.parse(line));
      if (!result.success || result.data.questionId !== questionId) return;
      const part = result.data;
      if (part.type === "text") {
        updateTurn((turn) => ({ ...turn, text: turn.text + part.text }));
        if (firstText && part.text.trim()) {
          firstText = false;
          // Wait for the text to paint; skip measurements from a superseded idea or request.
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!controller.signal.aborted && latestRequest.current === controller) {
              performance.measure("diversify:tutor-first-text", { start });
            }
          }));
        }
      } else {
        finished = true;
        updateTurn((turn) => ({ ...turn, finished: true, fallback: part.fallback }));
      }
    }

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...context, questionId, question: text }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const result = tutorError.safeParse(await response.json().catch(() => null));
        if (!result.success) throw new Error("Tutor unavailable.");
        updateTurn((turn) => ({ ...turn, error: result.data.error }), response.status === 503);
        return;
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
      updateTurn((turn) => ({ ...turn, error: "The Tutor was interrupted. Send your question again to retry." }), true);
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  const conversationView = turns.length > 0 && (
    <section className="chat-log engine-chat" aria-label="Tutor conversation">
      {turns.map((turn) => (
        <div className="chat-turn" key={turn.id}>
          <p className="chat-user">{turn.question}</p>
          <div className="chat-tutor">
            <p className="eyebrow">{turn.fallback ? "From the Lesson" : "Tutor"}</p>
            {turn.text.split(/\r?\n(?:[^\S\r\n]*\r?\n)+/).filter((paragraph) => paragraph.trim()).map((paragraph, index) => (
              <p className="tutor-copy" key={index}>{paragraph.trim()}</p>
            ))}
            {!turn.finished && !turn.text && !turn.error && <p className="tutor-copy">Thinking…</p>}
            {turn.error && <p className="tutor-notice" role="status">{turn.error}</p>}
          </div>
        </div>
      ))}
    </section>
  );

  const composer = canAsk ? (
    <form className="composer engine-composer" ref={composerForm} method="post" aria-labelledby={labelId} onSubmit={ask}>
      <label className="field-label" id={labelId} htmlFor={`${labelId}-question`}>Ask about this Lesson</label>
      <div className="form-row">
        <input className="text-input" id={`${labelId}-question`} name="question" value={question}
          required maxLength={MAX_TUTOR_QUESTION_LENGTH} enterKeyHint="send"
          onChange={(event) => {
            const next = event.currentTarget.value;
            setConversation((previous) => ({ ...previous, question: next }));
          }} />
        <button className="button primary" type="submit" disabled={!available || streaming}>Send</button>
      </div>
      <p className="visually-hidden" role="status">{streaming ? "Tutor replying" : lastTurn?.finished ? "Tutor reply ready" : ""}</p>
    </form>
  ) : (
    <div className="composer">
      <a className="button" href={signInPath}>Sign in to ask the Tutor</a>
    </div>
  );

  return { composer, conversation: conversationView, onTutorScroll };
}
