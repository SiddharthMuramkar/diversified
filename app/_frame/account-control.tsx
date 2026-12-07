"use client";

import { usePathname } from "next/navigation";
import { useRef, useState, type MouseEvent } from "react";
import { useAuth } from "@/app/_auth/auth-provider";
import type { AccountUser } from "@/lib/auth/handlers";
import { signInHref } from "@/lib/auth/return-to";
import styles from "./account-menu.module.css";
import { useAnchoredPopover } from "./use-anchored-popover";

const MENU_ID = "account-menu";

function Avatar({ user, size }: { user: AccountUser; size: "small" | "large" }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={styles.avatar} data-size={size} aria-hidden="true">
      {user.avatarUrl && !failed ? (
        // A provider's photo: no referrer, and initials if it fails to load.
        <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setFailed(true)} />
      ) : (
        user.initials
      )}
    </span>
  );
}

/** A plain click opens the dialog; a modified click opens /sign-in like any link. */
function opensDialog(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

// Who is signed in, in the bar on wide screens and in the small-screen menu.
// Signed out it is a "Sign in" link, so it works before JavaScript loads.
// While the first session check runs it is a placeholder the size of the
// avatar if this browser was signed in last time (html[data-auth=likely],
// set before paint by AUTH_HINT_SCRIPT), so the bar never jumps.
export default function AccountControl({ variant, onBeforeSignIn }: {
  variant: "bar" | "menu";
  /** The small-screen menu closes itself before the sign-in dialog opens. */
  onBeforeSignIn?: () => void;
}) {
  const pathname = usePathname();
  const { auth, openSignIn, signOut } = useAuth();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const { open, style, onToggle, hide } = useAnchoredPopover(trigger, menu, "end");
  const [signingOut, setSigningOut] = useState(false);

  if (auth.status === "unavailable") return null;
  // The page is the sign-in form already.
  if (auth.status !== "signed-in" && pathname.startsWith("/sign-in")) return null;

  async function onSignOut() {
    setSigningOut(true);
    hide();
    await signOut();
    setSigningOut(false);
  }

  if (auth.status !== "signed-in") {
    const checking = auth.status === "checking";
    return (
      <>
        {checking && <span className={styles.skeleton} data-variant={variant} aria-hidden="true" />}
        <a
          className={`button ${styles.signIn}`}
          data-variant={variant}
          href={signInHref(pathname)}
          data-account-sign-in=""
          data-checking={checking || undefined}
          onClick={(event) => {
            if (!opensDialog(event)) return;
            event.preventDefault();
            onBeforeSignIn?.();
            openSignIn();
          }}
        >
          Sign in
        </a>
      </>
    );
  }

  const { user } = auth;

  if (variant === "menu") {
    return (
      <div className={styles.menuAccount}>
        <div className={styles.identity}>
          <Avatar user={user} size="large" />
          <div className={styles.who}>
            <p className={styles.name}>{user.name}</p>
            {user.email !== user.name && <p className={styles.email}>{user.email}</p>}
          </div>
        </div>
        <button className="button" type="button" onClick={onSignOut} disabled={signingOut} aria-busy={signingOut || undefined}>
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        ref={trigger}
        className={`button quiet ${styles.trigger}`}
        type="button"
        popoverTarget={MENU_ID}
        aria-controls={MENU_ID}
        aria-expanded={open}
        data-account-button=""
      >
        <Avatar user={user} size="small" />
        <span className="visually-hidden">Account: {user.name}</span>
      </button>
      {/* Right after its trigger, so Tab moves from the avatar into the panel. */}
      <div ref={menu} id={MENU_ID} className={styles.menu} popover="auto" style={style} onToggle={onToggle}>
        <div className={styles.identity}>
          <Avatar user={user} size="large" />
          <div className={styles.who}>
            <p className={styles.name}>{user.name}</p>
            {user.email !== user.name && <p className={styles.email}>{user.email}</p>}
          </div>
        </div>
        <button
          className={`button ${styles.signOut}`}
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          aria-busy={signingOut || undefined}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </>
  );
}
