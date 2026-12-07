"use client";

import { useAuth } from "@/app/_auth/auth-provider";
import styles from "./_tutor-access.module.css";

const MESSAGE = {
  "signed-out": "Sign in to ask the live Tutor follow-up questions about Trent’s accounts. You can read, explore Widgets and take the Final assessment without an account.",
  unavailable: "Sign-in isn’t available on this address. You can still use this Lesson without an account.",
} as const;

// Whether the live Tutor can answer, above a pilot Lesson's workspace. It
// reads the account state in the browser, so the Lesson page stays static.
export default function TutorAccess() {
  const { auth, openSignIn } = useAuth();

  if (auth.status === "checking") {
    // Holds the panel's place without claiming either state.
    return <aside className={styles.panel} aria-busy="true" aria-label="Live Tutor"><p className={styles.placeholder}>Checking your account…</p></aside>;
  }

  return (
    <aside className={styles.panel} aria-labelledby="tutor-access-title">
      <div>
        <h2 id="tutor-access-title" className={styles.title}>Live Tutor</h2>
        <p id="tutor-access-message">
          {auth.status === "signed-in" ? <>Signed in as <strong className={styles.who}>{auth.user.name}</strong>. Ask the Tutor below.</> : MESSAGE[auth.status]}
        </p>
      </div>
      {auth.status === "signed-out" && (
        <button
          className={`button ${styles.action}`}
          type="button"
          aria-describedby="tutor-access-message"
          onClick={() => openSignIn({ focusAfter: () => document.querySelector<HTMLElement>("textarea[name='question']") })}
        >
          Sign in to ask the Tutor
        </button>
      )}
    </aside>
  );
}
