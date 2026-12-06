"use client";

import { useEffect, useRef, useState } from "react";
import {
  applyEngineWrite, findKeyIdea, initialEngineProgress, parseEngineProgress, parseWidgetInputs, widgetInputsAt,
  type EngineWrite, type LessonDefinition, type LessonProgress, type WidgetInputs,
} from "@/lib/lesson-engine";

type Status = "loading" | "local" | "saved" | "saving" | "error" | "checkpoint-error" | "conflict";
const SAVE_DELAY = 350;

function sameInputs(a: WidgetInputs, b: WidgetInputs) {
  return Object.entries(a).every(([key, value]) => b[key] === value);
}

export function useEngineProgress(lesson: LessonDefinition, authenticated: boolean) {
  const endpoint = `/api/progress/lessons/${encodeURIComponent(lesson.id)}`;
  const storageKey = `diversify-progress:${lesson.id}:v${lesson.version}`;
  const [progress, setProgress] = useState(() => initialEngineProgress(lesson));
  const [status, setStatus] = useState<Status>("loading");
  const [ready, setReady] = useState(false);
  const [grading, setGrading] = useState(false);
  const draft = useRef(progress);
  const saved = useRef<LessonProgress | null>(null);
  const conflict = useRef<LessonProgress | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const submitting = useRef(false);

  function apply(value: LessonProgress) {
    draft.current = value;
    setProgress(value);
  }

  async function request(method: "GET" | "PUT" | "POST", body?: object, signal?: AbortSignal) {
    const response = await fetch(endpoint, {
      method, signal, cache: "no-store",
      ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (!response.ok && response.status !== 409) throw new Error("Progress is unavailable.");
    const result = parseEngineProgress(lesson, (await response.json()).progress);
    if (!result) throw new Error("Invalid saved progress.");
    return { result, conflicted: response.status === 409 };
  }

  async function readSaved(signal?: AbortSignal) {
    setStatus("loading");
    try {
      const { result } = await request("GET", undefined, signal);
      if (signal?.aborted) return;
      saved.current = result;
      apply(result);
      setReady(true);
      setStatus("saved");
    } catch {
      if (!signal?.aborted) setStatus("error");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const frame = window.requestAnimationFrame(() => {
      if (authenticated) {
        void readSaved(controller.signal);
        return;
      }
      try {
        const raw = localStorage.getItem(storageKey);
        const value = raw && parseEngineProgress(lesson, JSON.parse(raw));
        if (value) apply(value);
      } catch {
        // The learner can still use the Lesson when storage is unavailable.
      }
      setReady(true);
      setStatus("local");
    });
    return () => {
      window.cancelAnimationFrame(frame);
      controller.abort();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [authenticated, lesson, storageKey]);

  function saveLocal(value: LessonProgress) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
      setStatus("local");
    } catch {
      setStatus("error");
    }
  }

  async function write(method: "PUT" | "POST", command: EngineWrite) {
    const { result, conflicted } = await request(method, {
      version: lesson.version, revision: saved.current?.revision, ...command,
    });
    if (conflicted) {
      conflict.current = result;
      setStatus("conflict");
      return null;
    }
    saved.current = result;
    return result;
  }

  function flush() {
    if (timer.current) clearTimeout(timer.current);
    if (saving.current) return saving.current;
    if (!saved.current || conflict.current || submitting.current) return Promise.resolve(false);

    saving.current = (async () => {
      try {
        while (saved.current && !submitting.current) {
          const idea = findKeyIdea(lesson, draft.current.currentIdeaId);
          if (!idea) break;
          const inputs = widgetInputsAt(idea, draft.current);
          if (sameInputs(inputs, widgetInputsAt(idea, saved.current))) break;

          const result = await write("PUT", { ideaId: idea.id, inputs });
          if (!result) return false;
          const latest = widgetInputsAt(idea, draft.current);
          apply(sameInputs(latest, inputs) ? result : {
            ...result,
            ideas: { ...result.ideas, [idea.id]: { attempts: result.ideas[idea.id].attempts, inputs: latest } },
          });
        }
        if (!submitting.current) setStatus("saved");
        return true;
      } catch {
        setStatus("error");
        return false;
      }
    })().finally(() => { saving.current = null; });

    return saving.current;
  }

  function changeInputs(input: WidgetInputs) {
    const idea = findKeyIdea(lesson, draft.current.currentIdeaId);
    if (!idea || !ready || conflict.current || submitting.current) return;
    const inputs = parseWidgetInputs(idea.widget, input);
    if (!inputs || sameInputs(inputs, widgetInputsAt(idea, draft.current))) return;
    const next = applyEngineWrite(lesson, draft.current, { ideaId: idea.id, inputs });
    if (!next) return;
    if (document.visibilityState === "visible") {
      const start = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() =>
        performance.measure("diversify:widget-input-to-paint", { start })
      ));
    }
    if (!authenticated) {
      apply(next);
      saveLocal(next);
      return;
    }

    apply({ ...next, revision: draft.current.revision });
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush(); }, SAVE_DELAY);
  }

  async function submitCheckpoint(answer: string, reason: string) {
    const idea = findKeyIdea(lesson, draft.current.currentIdeaId);
    if (!idea || !ready || conflict.current || submitting.current) return;
    const command = { ideaId: idea.id, inputs: widgetInputsAt(idea, draft.current), answer, reason };
    if (!authenticated) {
      const next = applyEngineWrite(lesson, draft.current, command);
      if (next) {
        apply(next);
        saveLocal(next);
      }
      return;
    }

    if (!saved.current) return;
    submitting.current = true;
    setGrading(true);
    if (timer.current) clearTimeout(timer.current);
    setStatus("saving");
    try {
      // A Checkpoint also carries the latest Widget inputs, including edits
      // made while the previous Widget save was in flight.
      await saving.current;
      if (conflict.current) return;
      setStatus("saving");
      const result = await write("POST", command);
      if (result) {
        apply(result);
        setStatus("saved");
      }
    } catch {
      setStatus("checkpoint-error");
    } finally {
      submitting.current = false;
      setGrading(false);
    }
  }

  function retry() {
    if (!authenticated) {
      saveLocal(draft.current);
    } else if (conflict.current) {
      saved.current = conflict.current;
      apply(conflict.current);
      conflict.current = null;
      setStatus("saved");
    } else if (saved.current) {
      setStatus("saving");
      void flush();
    } else {
      void readSaved();
    }
  }

  return {
    progress, status, ready, grading, changeInputs, submitCheckpoint, retry,
    getSnapshot: () => draft.current,
  };
}
