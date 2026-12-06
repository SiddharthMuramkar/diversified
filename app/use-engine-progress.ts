"use client";

import { useEffect, useRef, useState } from "react";
import {
  applyEngineWrite, findKeyIdea, initialEngineProgress, parseEngineProgress, parseWidgetInputs, widgetInputsAt,
  type LessonDefinition, type LessonProgress, type WidgetInputs,
} from "@/lib/lesson-engine";

type Status = "loading" | "local" | "memory-only";

function sameInputs(a: WidgetInputs, b: WidgetInputs) {
  return Object.entries(a).every(([key, value]) => b[key] === value);
}

export function useEngineProgress(lesson: LessonDefinition) {
  const storageKey = `diversify-progress:${lesson.id}:v${lesson.version}`;
  const [progress, setProgress] = useState(() => initialEngineProgress(lesson));
  const [status, setStatus] = useState<Status>("loading");
  const draft = useRef(progress);

  useEffect(() => {
    // Wait until after hydration to read browser storage.
    const frame = window.requestAnimationFrame(() => {
      let raw: string | null;
      try {
        raw = localStorage.getItem(storageKey);
      } catch {
        setStatus("memory-only");
        return;
      }
      if (raw !== null) {
        try {
          const saved = parseEngineProgress(lesson, JSON.parse(raw));
          if (saved) {
            draft.current = saved;
            setProgress(saved);
          }
        } catch {
          // Malformed data leaves the lesson at its initial state.
        }
      }
      setStatus("local");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lesson, storageKey]);

  function apply(next: LessonProgress) {
    draft.current = next;
    setProgress(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStatus("local");
    } catch {
      setStatus("memory-only");
    }
  }

  function changeInputs(input: WidgetInputs) {
    const current = draft.current;
    if (status === "loading" || progress.currentIdeaId !== current.currentIdeaId) return;
    const idea = findKeyIdea(lesson, current.currentIdeaId);
    if (!idea) return;
    const inputs = parseWidgetInputs(idea.widget, input);
    if (!inputs || sameInputs(inputs, widgetInputsAt(idea, current))) return;
    const next = applyEngineWrite(lesson, current, { ideaId: idea.id, inputs });
    if (!next) return;
    if (document.visibilityState === "visible") {
      const start = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() =>
        performance.measure("diversify:widget-input-to-paint", { start })
      ));
    }
    apply(next);
  }

  function submitCheckpoint(ideaId: string, answer: string, reason: string) {
    const current = draft.current;
    if (status === "loading" || ideaId !== current.currentIdeaId) return;
    const idea = findKeyIdea(lesson, ideaId);
    if (!idea) return;
    const next = applyEngineWrite(lesson, current, {
      ideaId, inputs: widgetInputsAt(idea, current), answer, reason,
    });
    if (next) apply(next);
  }

  return { progress, status, changeInputs, submitCheckpoint };
}
