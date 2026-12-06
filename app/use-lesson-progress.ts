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
// Where a guest's progress was kept before the product was renamed.
const LEGACY_PROGRESS_KEY = `value-it-progress-v${LESSON_VERSION}`;
const progressResponse = z.object({
  progress: z.object({
    step: z.enum(lessonSteps),
    rateBps: rateSchema,
    revision: revisionSchema,
    completed: z.boolean(),
    attempts: z.number().int().nonnegative(),
    hint: z.string().nullable(),
  }),
});

type SaveStatus = "loading" | "local" | "saved" | "saving" | "error" | "conflict";

function readLocalProgress() {
  const saved = localStorage.getItem(PROGRESS_KEY);
  if (saved !== null) return saved;

  const legacy = localStorage.getItem(LEGACY_PROGRESS_KEY);
  if (legacy !== null) {
    localStorage.setItem(PROGRESS_KEY, legacy);
    localStorage.removeItem(LEGACY_PROGRESS_KEY);
  }
  return legacy;
}

async function writeProgress(path: string, method: "PUT" | "POST", body: object) {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok && response.status !== 409) throw new Error("Unable to save progress.");
  return { status: response.status, progress: progressResponse.parse(await response.json()).progress };
}

export function useLessonProgress(authenticated: boolean) {
  const [progress, setProgress] = useState(initialProgress);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [conflict, setConflict] = useState<Progress | null>(null);
  const [grading, setGrading] = useState(false);
  const [savedStep, setSavedStep] = useState<LessonStep | null>(null);
  const current = useRef(initialProgress);
  const lastSaved = useRef<Progress | null>(null);
  const checkpointInFlight = useRef(false);
  const conflictRef = useRef<Progress | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function apply(next: Progress) {
    current.current = next;
    setProgress(next);
  }

  function rememberSaved(next: Progress) {
    lastSaved.current = next;
    setSavedStep(next.step);
  }

  async function readSaved(signal?: AbortSignal) {
    try {
      setStatus("loading");
      const response = await fetch("/api/progress", { cache: "no-store", signal });
      if (!response.ok) throw new Error("Unable to load progress.");
      const saved = progressResponse.parse(await response.json()).progress;
      if (signal?.aborted) return;
      rememberSaved(saved);
      apply(saved);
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
        const raw = readLocalProgress();
        const saved = raw && progressResponse.safeParse(JSON.parse(raw));
        if (saved && saved.success) apply(saved.data.progress);
      } catch {
        // A guest can still use the lesson when browser storage is unavailable.
      }
      setStatus("local");
    });

    return () => {
      window.cancelAnimationFrame(frame);
      controller.abort();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [authenticated]);

  function remember(next: Progress) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: next }));
      setStatus("local");
    } catch {
      setStatus("error");
    }
  }

  function flagConflict(saved: Progress) {
    conflictRef.current = saved;
    setConflict(saved);
    setStatus("conflict");
  }

  function flush() {
    if (timer.current) clearTimeout(timer.current);
    if (saving.current) return saving.current;
    if (!lastSaved.current || conflictRef.current || checkpointInFlight.current) return Promise.resolve(false);

    saving.current = (async () => {
      try {
        while (lastSaved.current) {
          const draft = current.current;
          const saved = lastSaved.current;
          if (draft.step === saved.step && draft.rateBps === saved.rateBps) break;
          const { status: result, progress: update } = await writeProgress("/api/progress", "PUT", {
            revision: saved.revision,
            step: draft.step,
            rateBps: draft.rateBps,
          });

          if (result === 409) {
            flagConflict(update);
            return false;
          }

          rememberSaved(update);
          apply({
            ...update,
            step: current.current.step === draft.step ? update.step : current.current.step,
            rateBps: current.current.rateBps === draft.rateBps ? update.rateBps : current.current.rateBps,
          });
        }

        setStatus("saved");
        return true;
      } catch {
        setStatus("error");
        return false;
      }
    })().finally(() => { saving.current = null; });

    return saving.current;
  }

  function edit(next: Progress, immediate: boolean) {
    apply(next);

    if (!authenticated) {
      remember(next);
      return;
    }

    if (!lastSaved.current || conflictRef.current || checkpointInFlight.current) return;

    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    if (immediate) void flush();
    else timer.current = setTimeout(() => { void flush(); }, 350);
  }

  function changeRate(rateBps: number) {
    if (status !== "loading" && current.current.rateBps !== rateBps) {
      edit({ ...current.current, rateBps }, false);
    }
  }

  function advance(step: LessonStep) {
    const draft = current.current;
    if (status === "loading" || lessonSteps[lessonSteps.indexOf(draft.step) + 1] !== step || step === "review") return;
    if (authenticated && (!lastSaved.current || lastSaved.current.step !== draft.step || conflictRef.current)) return;
    edit({ ...draft, step }, true);
  }

  async function submitCheckpoint(direction: CheckpointDirection, reason: CheckpointReason) {
    const draft = current.current;
    if (draft.step !== "checkpoint" || checkpointInFlight.current || status === "loading") return;
    if (!authenticated) {
      const result = gradeCheckpoint(direction, reason);
      edit({ ...draft, step: result.passed ? "review" : "checkpoint", completed: result.passed, attempts: draft.attempts + 1, hint: result.hint }, true);
      return;
    }

    if (!lastSaved.current || conflictRef.current || grading) return;

    setGrading(true);
    const saved = await flush();
    if (!saved || !lastSaved.current) {
      setGrading(false);
      return;
    }

    checkpointInFlight.current = true;
    setStatus("saving");
    let committed = false;
    try {
      const rateBps = current.current.rateBps;
      const { status: result, progress: update } = await writeProgress("/api/progress/checkpoint", "POST", {
        revision: lastSaved.current.revision, rateBps, direction, reason,
      });

      if (result === 409) {
        flagConflict(update);
        return;
      }

      rememberSaved(update);
      apply({ ...update, rateBps: current.current.rateBps });
      committed = true;
      if (current.current.rateBps === update.rateBps) setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      checkpointInFlight.current = false;
      setGrading(false);
    }

    if (committed && lastSaved.current.rateBps !== current.current.rateBps) void flush();
  }

  function retry() {
    if (conflictRef.current) {
      const saved = conflictRef.current;
      conflictRef.current = null;
      rememberSaved(saved);
      setConflict(null);
      apply(saved);
      setStatus("saved");
    } else if (lastSaved.current) {
      setStatus("saving");
      void flush();
    } else {
      void readSaved();
    }
  }

  return {
    progress, status, conflict, grading, changeRate, advance, submitCheckpoint, retry,
    stepPending: authenticated && (savedStep !== progress.step || Boolean(conflict)),
    getProgress: () => current.current,
  };
}
