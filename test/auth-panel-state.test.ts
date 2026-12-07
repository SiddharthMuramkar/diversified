import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCode, normalizeCode, normalizeEmail } from "../lib/auth/input";
import {
  RESUME_WINDOW_MS,
  formatCountdown,
  initialPanelState,
  isEmbeddedBrowser,
  panelReducer,
  parseLastMethod,
  resendSecondsLeft,
  type PanelAction,
  type PanelState,
} from "../lib/auth/panel-state";

const NOW = 1_000_000;
const run = (actions: PanelAction[], state: PanelState = initialPanelState()) => actions.reduce(panelReducer, state);
const sent = run([
  { type: "email-changed", value: "asha@example.com" },
  { type: "send-started" },
  { type: "send-succeeded", email: "asha@example.com", resendAfter: 30, now: NOW },
]);

test("sending a code moves to the code step with a 30 second resend cooldown", () => {
  assert.equal(sent.step, "code");
  assert.equal(sent.sentTo, "asha@example.com");
  assert.equal(sent.busy, null);
  assert.equal(resendSecondsLeft(sent, NOW), 30);
  assert.equal(resendSecondsLeft(sent, NOW + 29_001), 1);
  assert.equal(resendSecondsLeft(sent, NOW + 30_000), 0);
  assert.equal(formatCountdown(27), "0:27");
  assert.equal(formatCountdown(75), "1:15");
});

test("a pasted code is cleaned and submits itself once at six digits", () => {
  const typed = run([{ type: "code-changed", value: "12345" }], sent);
  assert.equal(typed.submitRequested, false);
  const full = panelReducer(typed, { type: "code-changed", value: "123456" });
  assert.equal(full.submitRequested, true);
  const started = panelReducer(full, { type: "verify-started" });
  assert.equal(started.submitRequested, false);
  assert.equal(started.busy, "verify");
  // A busy panel ignores a repeat of the same code.
  assert.equal(panelReducer(started, { type: "code-changed", value: "123456" }).submitRequested, false);

  const pasted = panelReducer(sent, { type: "code-changed", value: "Your code: 987 654" });
  assert.equal(pasted.code, "987654");
  assert.equal(pasted.submitRequested, true);
});

test("a wrong code is cleared with an inline error, so it cannot resubmit itself", () => {
  const failed = run([
    { type: "code-changed", value: "111111" },
    { type: "verify-started" },
    { type: "verify-failed", failure: "invalid_code", now: NOW },
  ], sent);
  assert.equal(failed.step, "code");
  assert.equal(failed.code, "");
  assert.equal(failed.error?.failure, "invalid_code");
  assert.match(failed.error?.message ?? "", /didn’t match/);
  const retyped = panelReducer(failed, { type: "code-changed", value: "1" });
  assert.equal(retyped.error, null);
});

test("an expired code step returns to the start; a WorkOS blip keeps the code for a retry", () => {
  const expired = run([{ type: "code-changed", value: "123456" }, { type: "verify-started" }, { type: "verify-failed", failure: "expired", now: NOW }], sent);
  assert.equal(expired.step, "choose");
  const blip = run([{ type: "code-changed", value: "123456" }, { type: "verify-started" }, { type: "verify-failed", failure: "unavailable", now: NOW }], sent);
  assert.equal(blip.code, "123456");
  assert.equal(blip.submitRequested, false);
});

test("a rate limit extends the resend cooldown", () => {
  const limited = panelReducer(sent, { type: "send-failed", failure: "rate_limited", retryAfter: 90, now: NOW });
  assert.equal(resendSecondsLeft(limited, NOW), 90);
});

test("closing mid-flow resumes the code step for ten minutes", () => {
  assert.equal(panelReducer(sent, { type: "reopened", now: NOW + RESUME_WINDOW_MS - 1 }).step, "code");
  const stale = panelReducer(sent, { type: "reopened", now: NOW + RESUME_WINDOW_MS + 1 });
  assert.equal(stale.step, "choose");
  assert.equal(stale.email, "asha@example.com");
});

test("a social button shows its pending state until the page comes back from the provider", () => {
  const pending = panelReducer(initialPanelState(), { type: "social-started", provider: "google" });
  assert.equal(pending.busy, "google");
  assert.equal(panelReducer(pending, { type: "social-reset" }).busy, null);
  assert.equal(panelReducer(panelReducer(sent, { type: "send-started" }), { type: "social-reset" }).busy, "send");
});

test("using a different email returns to the start with the address kept for editing", () => {
  const back = panelReducer(sent, { type: "use-different-email" });
  assert.equal(back.step, "choose");
  assert.equal(back.email, "asha@example.com");
  assert.equal(back.sentTo, null);
});

test("input cleanup matches the server's rules", () => {
  assert.equal(cleanCode("１２３-４５６"), "123456");
  assert.equal(cleanCode("1234567"), "123456");
  assert.equal(normalizeCode("123 456"), "123456");
  assert.equal(normalizeCode("12345"), null);
  assert.equal(normalizeEmail("  Asha@Example.COM "), "asha@example.com");
  for (const bad of ["asha", "asha@", "@example.com", "a b@example.com", "asha@example", `${"a".repeat(250)}@example.com`, 42]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
});

test("the last-used method and in-app browsers are recognised", () => {
  assert.equal(parseLastMethod("google"), "google");
  assert.equal(parseLastMethod("email"), "email");
  assert.equal(parseLastMethod("twitter"), null);
  assert.equal(parseLastMethod(null), null);
  assert.equal(isEmbeddedBrowser("Mozilla/5.0 (iPhone) Instagram 300.0"), true);
  assert.equal(isEmbeddedBrowser("Mozilla/5.0 [FBAN/FBIOS;FBAV/400.0]"), true);
  assert.equal(isEmbeddedBrowser("Mozilla/5.0 (iPhone) LinkedInApp"), true);
  assert.equal(isEmbeddedBrowser("Mozilla/5.0 (Macintosh) Safari/605.1.15"), false);
});
