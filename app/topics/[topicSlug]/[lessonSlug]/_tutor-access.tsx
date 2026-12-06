import { signOutOfTutor } from "@/app/_auth/sign-out";
import { DEFAULT_PILOT_LESSON_PATH } from "@/lib/pilot-lesson-path";
import { tutorAuthState } from "@/lib/workos-tutor-auth";
import styles from "./_tutor-access.module.css";

const accessMessage = {
  "signed-out": "Sign in to try account access for the live Tutor. Live replies aren’t available yet. You can use this Lesson without an account.",
  "signed-in": "You’re signed in. Use the Tutor composer in the Lesson workspace where live turns are enabled.",
  unavailable: "Sign-in is unavailable here. You can still use this Lesson without an account.",
};

export default async function TutorAccess({ returnTo }: { returnTo: string }) {
  const state = await tutorAuthState();
  const message = state === "signed-out" && returnTo === DEFAULT_PILOT_LESSON_PATH
    ? "Sign in to ask the live Tutor follow-up questions about Trent’s accounts. You can read, explore Widgets and take the Final assessment without an account."
    : accessMessage[state];

  return (
    <aside className={styles.panel} aria-labelledby="tutor-access-title">
      <div>
        <h2 id="tutor-access-title" className={styles.title}>Live Tutor</h2>
        <p id="tutor-access-message">{message}</p>
      </div>
      {state === "signed-out" && (
        <a className={`button ${styles.action}`} href={`/auth/sign-in?${new URLSearchParams({ returnTo })}`}
          aria-describedby="tutor-access-message">Sign in with WorkOS</a>
      )}
      {state === "signed-in" && (
        <form action={signOutOfTutor} aria-labelledby="tutor-sign-out">
          <input type="hidden" name="returnTo" value={returnTo} />
          <button id="tutor-sign-out" className={`button ${styles.action}`} type="submit">Sign out</button>
        </form>
      )}
    </aside>
  );
}
