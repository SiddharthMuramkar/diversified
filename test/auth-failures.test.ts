import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTH_FAILURES, FAILURE_COPY, classifyAuthError, emailVerificationRequired } from "../lib/auth/failures";

// Shapes of the errors @workos-inc/node 12 throws (see handleHttpError).
const rateLimited = { name: "RateLimitExceededException", status: 429, retryAfter: 12, requestID: "req_1" };
const unprocessable = { name: "UnprocessableEntityException", status: 422, code: "invalid_email", requestID: "req_2" };
const badCode = { name: "OauthException", status: 400, error: "invalid_grant", requestID: "req_3" };
const genericBad = { name: "GenericServerException", status: 400, requestID: "req_4" };
const expiredCode = { name: "GenericServerException", status: 400, code: "one_time_code_expired", requestID: "req_5" };
const outage = { name: "GenericServerException", status: 503, requestID: "req_6" };
const badKey = { name: "UnauthorizedException", status: 401, requestID: "req_7" };
const mfa = { name: "AuthenticationException", status: 403, code: "mfa_enrollment", requestID: "req_8" };
const disabled = { name: "BadRequestException", status: 400, code: "authentication_method_not_allowed", requestID: "req_9" };
const network = Object.assign(new Error("fetch failed"), { cause: new TypeError("fetch failed") });

test("rate limits carry WorkOS's wait, or a default", () => {
  assert.deepEqual(classifyAuthError("email_send", rateLimited), { failure: "rate_limited", retryAfter: 12, requestId: "req_1" });
  assert.equal(classifyAuthError("email_verify", { status: 429 }).retryAfter, 30);
});

test("each step reads a 4xx in its own terms", () => {
  assert.equal(classifyAuthError("email_send", unprocessable).failure, "invalid_email");
  assert.equal(classifyAuthError("email_send", genericBad).failure, "invalid_email");
  assert.equal(classifyAuthError("email_verify", badCode).failure, "invalid_code");
  assert.equal(classifyAuthError("email_verify", genericBad).failure, "invalid_code");
  assert.equal(classifyAuthError("callback", badCode).failure, "expired");
  assert.equal(classifyAuthError("email_verify", expiredCode).failure, "expired");
  assert.equal(classifyAuthError("social_start", badCode).failure, "unavailable");
});

test("AuthKit-only steps and disabled methods are unsupported here", () => {
  assert.equal(classifyAuthError("callback", mfa).failure, "unsupported_method");
  assert.equal(classifyAuthError("email_verify", disabled).failure, "unsupported_method");
  assert.equal(classifyAuthError("email_send", { status: 403 }).failure, "unsupported_method");
});

test("outages, bad keys, network failures and non-errors are unavailable", () => {
  for (const error of [outage, badKey, network, undefined, null, "boom", 42]) {
    assert.equal(classifyAuthError("email_send", error).failure, "unavailable", String(error));
  }
});

test("classification keeps the code and request id for logs", () => {
  assert.deepEqual(classifyAuthError("email_verify", badCode), { failure: "invalid_code", code: "invalid_grant", requestId: "req_3" });
});

test("every failure has learner-facing copy", () => {
  for (const failure of AUTH_FAILURES) assert.ok(FAILURE_COPY[failure].length > 10, failure);
});

test("an unverified provider address yields the pending token and address", () => {
  const error = {
    name: "AuthenticationException",
    status: 403,
    code: "email_verification_required",
    pendingAuthenticationToken: "pat_123",
    rawData: { code: "email_verification_required", user: { email: "learner@example.com" } },
  };
  assert.deepEqual(emailVerificationRequired(error), { pendingToken: "pat_123", email: "learner@example.com" });
  assert.equal(emailVerificationRequired({ ...error, pendingAuthenticationToken: undefined }), null);
  assert.equal(emailVerificationRequired(mfa), null);
  assert.equal(emailVerificationRequired(null), null);
});
