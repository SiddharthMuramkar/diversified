import assert from "node:assert/strict";
import { test } from "node:test";
import { pilotLessonPath, pilotLessonReturnPath } from "../lib/pilot-lesson-path";

test("Tutor auth can return to either pilot Lesson", () => {
  assert.equal(pilotLessonPath("/topics/numbers-and-stats/company-accounts"), "/topics/numbers-and-stats/company-accounts");
  assert.equal(pilotLessonPath("/topics/numbers-and-stats/when-a-sale-counts"), "/topics/numbers-and-stats/when-a-sale-counts");
  assert.equal(pilotLessonReturnPath("/topics/numbers-and-stats/when-a-sale-counts"), "/topics/numbers-and-stats/when-a-sale-counts");
});

test("Tutor auth does not accept an external, rewritten, or non-pilot return path", () => {
  for (const path of [
    "https://example.com/topics/numbers-and-stats/company-accounts",
    "//example.com/topics/numbers-and-stats/company-accounts",
    "/topics/numbers-and-stats/company-accounts?next=//example.com",
    "/topics/numbers-and-stats/company-accounts#assessment",
    "/topics/numbers-and-stats/other/../company-accounts",
    "/topics/numbers-and-stats/%63ompany-accounts",
    "/classes/numbers-and-stats/company-accounts",
    "/topics/numbers-and-stats/profit-and-cash",
    null,
  ]) {
    assert.equal(pilotLessonPath(path), null, String(path));
    assert.equal(pilotLessonReturnPath(path), "/topics/numbers-and-stats/company-accounts", String(path));
  }
});
