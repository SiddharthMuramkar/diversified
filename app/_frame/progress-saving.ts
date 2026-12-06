import { useSyncExternalStore } from "react";

// One fact shared by the Lesson workspace and the site frame: is the Lesson
// saving progress right now? The workspace reports it and the frame's
// "Sign out" button waits for it, so signing out cannot cut a save short.
let saving = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function reportProgressSaving(next: boolean) {
  if (saving === next) return;
  saving = next;
  listeners.forEach((listener) => listener());
}

export function useProgressSaving() {
  return useSyncExternalStore(subscribe, () => saving, () => false);
}
