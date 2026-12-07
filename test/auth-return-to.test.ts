import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_RETURN_TO, safeReturnTo, signInHref } from "../lib/auth/return-to";

test("a same-origin page keeps its path, query and hash", () => {
  for (const path of [
    "/",
    "/topics",
    "/topics/numbers-and-stats/company-accounts",
    "/topics/numbers-and-stats/when-a-sale-counts?view=compare#tutor",
    "/sign-input",
    "/%2F%2Fexample.com",
  ]) {
    assert.equal(safeReturnTo(path), path, path);
  }
});

test("dot segments resolve on this origin", () => {
  assert.equal(safeReturnTo("/topics/numbers-and-stats/other/../company-accounts"), "/topics/numbers-and-stats/company-accounts");
});

test("off-site, scheme and protocol-relative return paths fall back to home", () => {
  for (const path of [
    "https://example.com/topics/numbers-and-stats/company-accounts",
    "//example.com/topics/numbers-and-stats/company-accounts",
    "///example.com",
    "/\\example.com",
    "\\\\example.com",
    "/\t/example.com",
    "/\n/example.com",
    "/ /example.com",
    "/..//example.com",
    "/a/../..//example.com",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "example.com",
    "",
  ]) {
    assert.equal(safeReturnTo(path), DEFAULT_RETURN_TO, JSON.stringify(path));
  }
});

test("control characters, overlong input and non-strings fall back to home", () => {
  for (const value of ["/a\u0000b", "/a\u007fb", "/a\u0085b", "/a b", `/${"x".repeat(2048)}`, null, undefined, 42, ["/"], {}]) {
    assert.equal(safeReturnTo(value), DEFAULT_RETURN_TO, JSON.stringify(value)?.slice(0, 40));
  }
});

test("sign-in, auth and API paths never become a return path, so sign-in cannot loop", () => {
  for (const path of [
    "/sign-in",
    "/sign-in?returnTo=/topics",
    "/sign-in/",
    "/auth",
    "/auth/callback?code=x",
    "/auth/sign-in?returnTo=/topics",
    "/api/tutor",
    "/topics/../sign-in",
  ]) {
    assert.equal(safeReturnTo(path), DEFAULT_RETURN_TO, path);
  }
});

test("the sign-in page link carries only a safe return path", () => {
  assert.equal(signInHref("/topics/numbers-and-stats/company-accounts"), "/sign-in?returnTo=%2Ftopics%2Fnumbers-and-stats%2Fcompany-accounts");
  assert.equal(signInHref("/"), "/sign-in");
  assert.equal(signInHref("https://example.com"), "/sign-in");
  assert.equal(signInHref("/topics", { error: "expired" }), "/sign-in?error=expired&returnTo=%2Ftopics");
});
