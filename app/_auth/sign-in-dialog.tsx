"use client";

import { useEffect, useId, useRef } from "react";
import type { SocialProvider } from "@/lib/auth/providers";
import SignInPanel from "./sign-in-panel";
import styles from "./sign-in.module.css";

// Sign-in over the current page: a native modal dialog, so the browser keeps
// focus inside, closes it on Escape or the back gesture, and makes the page
// inert. A card on wide screens and a full sheet on small ones. It stays
// mounted while closed, so a half-finished code step is still there on reopen.
export type SignInDialogState = Readonly<{ open: boolean; openedAt: number; returnTo: string }>;

export default function SignInDialog({ state, providers, onClose }: {
  state: SignInDialogState;
  providers: readonly SocialProvider[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (state.open && !element.open) {
      element.showModal();
      // React renders autoFocus as a script focus on mount, which a closed
      // dialog ignores; focus the step's first field now instead.
      element.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!state.open && element.open) {
      element.close();
    }
  }, [state.open, state.openedAt]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      // Click outside also closes where supported; Escape and back always do.
      {...{ closedby: "any" }}
      onClose={onClose}
    >
      <div className={styles.dialogBar}>
        <form method="dialog">
          <button className={`button quiet ${styles.close}`} type="submit">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            <span className="visually-hidden">Close</span>
          </button>
        </form>
      </div>
      <SignInPanel
        mode="dialog"
        titleId={titleId}
        providers={providers}
        returnTo={state.returnTo}
        openedAt={state.openedAt}
      />
    </dialog>
  );
}
