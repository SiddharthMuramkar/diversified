"use client";

import type { ClipboardEvent } from "react";
import { CODE_LENGTH, cleanCode } from "@/lib/auth/input";
import styles from "./sign-in.module.css";

// One text field for the whole code, drawn as six cells. A single field keeps
// the browser's and the OS's "code from Mail/Messages" autofill, pasting and
// screen readers working; split boxes break all three.
export default function OtpInput({ id, value, onChange, describedBy, invalid, busy, autoFocus }: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  describedBy: string;
  invalid: boolean;
  /** Read-only while checking: a disabled field would drop focus and leave the form. */
  busy: boolean;
  autoFocus?: boolean;
}) {
  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    // "123 456", "123-456" or a whole email line: keep the digits.
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    onChange(cleanCode(pasted));
  }

  return (
    <input
      id={id}
      name="code"
      className={styles.otp}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern={`\\d{${CODE_LENGTH}}`}
      enterKeyHint="go"
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      required
      value={value}
      onChange={(event) => onChange(cleanCode(event.target.value))}
      onPaste={handlePaste}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      readOnly={busy}
      aria-busy={busy || undefined}
      {...(autoFocus && { "data-autofocus": "" })}
    />
  );
}
