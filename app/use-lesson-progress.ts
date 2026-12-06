"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  LESSON_VERSION,
  gradeCheckpoint,
  initialProgress,
  lessonSteps,
  rateSchema,
  revisionSchema,
  type CheckpointDirection,
  type CheckpointReason,
  type LessonStep,
  type Progress,
} from "../lib/lesson";

const PROGRESS_KEY = `diversify-progress-v${LESSON_VERSION}`;
// Where progress was kept before the product was renamed.
const LEGACY_PROGRESS_KEY = `value-it-progress-v${LESSON_VERSION}`;
const storedProgress = z.object({
  progress: z.object({
    step: z.enum(lessonSteps),
    rateBps: rateSchema,
    revision: revisionSchema,
    completed: z.boolean(),
    attempts: z.number().int().nonnegative(),
    hint: z.string().nullable(),
  }).refine(({ completed, step }) => completed === (step === "review")),
});

type SaveStatus = "loading" | "local" | "memory-only";

function readLocalProgress() {
  const saved = localStorage.getItem(PROGRESS_KEY);
  if (saved !== null) return saved;

  const legacy = localStorage.getItem(LEGACY_PROGRESS_KEY);
  if (legacy !== null) {
    try {
      localStorage.setItem(PROGRESS_KEY, legacy);
      localStorage.removeItem(LEGACY_PROGRESS_KEY);
    } catch {
      // The old copy can still be loaded if it could not be moved.
    }
  }
  return legacy;
}

export function useLessonProgress() {
  const [progress, setProgress] = useState(initialProgress);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const current = useRef(initialProgress);

  useEffect(() => {
    function load() {
      let raw: string | null;
      try {
        raw = readLocalProgress();
      } catch {
        setStatus("memory-only");
        return;
      }

      if (raw !== null) {
        try {
          const parsed = storedProgress.safeParse(JSON.parse(raw));
          if (parsed.success) {
            current.current = parsed.data.progress;
            setProgress(parsed.data.progress);
          }
        } catch {
          // Start from the initial step if the saved record cannot be parsed.
        }
      }
      setStatus("local");
    }

    const frame = window.requestAnimationFrame(load);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function edit(next: Progress) {
    current.current = next;
    setProgress(next);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: next }));
      setStatus("local");
    } catch {
      setStatus("memory-only");
    }
  }

  function changeRate(rateBps: number) {
    if (status !== "loading" && current.current.rateBps !== rateBps) {
      edit({ ...current.current, rateBps });
    }
  }

  function advance(step: LessonStep) {
    const draft = current.current;
    if (status === "loading" || lessonSteps[lessonSteps.indexOf(draft.step) + 1] !== step || step === "review") return;
    edit({ ...draft, step });
  }

  function submitCheckpoint(direction: CheckpointDirection, reason: CheckpointReason) {
    const draft = current.current;
    if (draft.step !== "checkpoint" || status === "loading") return;
    const result = gradeCheckpoint(direction, reason);
    edit({ ...draft, step: result.passed ? "review" : "checkpoint", completed: result.passed, attempts: draft.attempts + 1, hint: result.hint });
  }

  return { progress, status, changeRate, advance, submitCheckpoint, getProgress: () => current.current };
}
