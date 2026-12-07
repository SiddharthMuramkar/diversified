"use client";

import { createContext, use, type ReactNode } from "react";

// The inline end of the Lesson bar belongs to the workspace below it. The page
// renders the bar on the server; a workspace that has controls for the bar
// (the pilot Lessons' Saved notes button) wraps the bar it was handed in
// LessonBarActions, and LessonBarActionsSlot inside the bar shows them.
const LessonBarActionsContext = createContext<ReactNode>(null);

export function LessonBarActions({ actions, children }: { actions: ReactNode; children: ReactNode }) {
  return <LessonBarActionsContext value={actions}>{children}</LessonBarActionsContext>;
}

export function LessonBarActionsSlot() {
  const actions = use(LessonBarActionsContext);
  if (actions === null || actions === undefined || actions === false) return null;
  return <div className="lesson-bar-actions">{actions}</div>;
}
