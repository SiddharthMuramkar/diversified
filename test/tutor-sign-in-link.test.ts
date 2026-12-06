import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { PILOT_LESSON_PATHS } from "../lib/pilot-lesson-path";
import { tutorSignInHref, type TutorSignInEntry } from "../lib/tutor-sign-in-link";
import { configuredWorkosCallback, workosCallback } from "../lib/workos-tutor-config";

const ORIGIN = "https://learn.example.com";
const CALLBACK = `${ORIGIN}/auth/callback`;
const FIRST_LESSON = "/topics/numbers-and-stats/company-accounts";
const SECOND_LESSON = "/topics/numbers-and-stats/when-a-sale-counts";
const entry: TutorSignInEntry = { origin: ORIGIN, pilotLessonPaths: PILOT_LESSON_PATHS };

test("Tutor sign-in starts on the canonical origin and returns to the current pilot Lesson", () => {
  assert.equal(tutorSignInHref(entry, FIRST_LESSON),
    "https://learn.example.com/auth/sign-in?returnTo=%2Ftopics%2Fnumbers-and-stats%2Fcompany-accounts");
  assert.equal(tutorSignInHref(entry, SECOND_LESSON),
    "https://learn.example.com/auth/sign-in?returnTo=%2Ftopics%2Fnumbers-and-stats%2Fwhen-a-sale-counts");
});

test("Tutor sign-in from elsewhere returns to Company accounts", () => {
  for (const path of [
    null,
    "/",
    "/topics/numbers-and-stats/profit-and-cash",
    `${SECOND_LESSON}?view=other`,
    `https://other.example.com${SECOND_LESSON}`,
  ]) {
    assert.equal(new URL(tutorSignInHref(entry, path)).searchParams.get("returnTo"), FIRST_LESSON, String(path));
  }
});

function setupWorkosConfig(t: TestContext) {
  const config = {
    WORKOS_CLIENT_ID: "test-client",
    WORKOS_COOKIE_PASSWORD: "x".repeat(32),
    NEXT_PUBLIC_WORKOS_REDIRECT_URI: CALLBACK,
  };
  for (const [key, value] of Object.entries(config)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }
}

test("the entry can discover the configured origin without allowing AuthKit on aliases", (t) => {
  setupWorkosConfig(t);
  assert.equal(configuredWorkosCallback()?.href, CALLBACK);
  assert.equal(workosCallback("LEARN.EXAMPLE.COM")?.href, CALLBACK);
  assert.equal(workosCallback("alias.example.com"), null);
  assert.equal(workosCallback(null), null);
});

test("the entry is unavailable with missing or invalid WorkOS config", (t) => {
  setupWorkosConfig(t);
  const clientId = process.env.WORKOS_CLIENT_ID!;
  delete process.env.WORKOS_CLIENT_ID;
  assert.equal(configuredWorkosCallback(), null);
  process.env.WORKOS_CLIENT_ID = clientId;

  const cookiePassword = process.env.WORKOS_COOKIE_PASSWORD!;
  process.env.WORKOS_COOKIE_PASSWORD = "too-short";
  assert.equal(configuredWorkosCallback(), null);
  process.env.WORKOS_COOKIE_PASSWORD = cookiePassword;

  delete process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
  assert.equal(configuredWorkosCallback(), null);

  for (const uri of [`${CALLBACK}?extra=1`, `${ORIGIN}/auth/sign-in`, "http://learn.example.com/auth/callback"]) {
    process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI = uri;
    assert.equal(configuredWorkosCallback(), null);
  }

  const local = "http://localhost:3109/auth/callback";
  process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI = local;
  assert.equal(configuredWorkosCallback()?.href, local);
  assert.equal(workosCallback("localhost:3109")?.href, local);
  assert.equal(workosCallback("127.0.0.1:3109"), null);
});
