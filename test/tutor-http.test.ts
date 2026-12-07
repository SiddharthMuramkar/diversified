import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/tutor/route';
import { handleTutorPost, type TutorHttpDeps } from '../lib/tutor/http';
import { runTutorTurn, type TutorTurnInput } from '../lib/tutor/tutor-turn';

const lessonId = 'company-accounts';
const url = 'http://localhost:3000/api/tutor';

function request(body: string): Request {
  return new Request(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
}

function fakeHttp(overrides: Partial<TutorHttpDeps> = {}): TutorHttpDeps {
  return {
    authenticate: async () => ({ userId: 'user_fixture', headers: new Headers({ 'X-Auth-Fixture': '1' }) }),
    configured: () => true,
    run: (userId, input) => runTutorTurn({
      getUserId: async () => userId,
      reserveQuota: async () => ({ allowed: false, reason: 'account_daily' }),
      getActiveRevision: async () => { throw new Error('Unexpected search'); },
      embedQuery: async () => { throw new Error('Unexpected embedding'); },
      retrieve: async () => { throw new Error('Unexpected retrieval'); },
      generate: async () => { throw new Error('Unexpected generation'); },
      newTurnId: () => 'fixture',
      logEvidence: () => {},
    }, input),
    ...overrides,
  };
}

test('real Tutor POST on an unconfigured host requires sign-in and is not cacheable', async () => {
  const response = await POST(new NextRequest('https://not-a-configured-host.invalid/api/tutor', {
    method: 'POST', body: '{}', headers: { host: 'not-a-configured-host.invalid' },
  }));
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { status: 'sign_in_required' });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('Tutor POST rejects null, malformed, oversized and malformed-history bodies with 400', async () => {
  for (const body of [
    'null', '[]', '{',
    JSON.stringify({ lessonId, question: 'Why?', history: [{ question: 'q', answer: 42 }] }),
    JSON.stringify({ lessonId, question: 'Why?', history: [{ question: 'q', answer: 'x'.repeat(4001) }] }),
    JSON.stringify({ lessonId, question: 'Why?', unused: 'x'.repeat(150_000) }),
  ]) {
    const response = await handleTutorPost(request(body), fakeHttp());
    assert.equal(response.status, 400, body.slice(0, 80));
    assert.equal((await response.json()).status, 'invalid_request');
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
});

test('Tutor POST gates services on verified identity and returns an uncached unavailable state', async () => {
  const body = JSON.stringify({ lessonId, question: 'Why?' });
  const signedOut = await handleTutorPost(request(body), fakeHttp({
    authenticate: async () => ({ userId: null }),
    configured: () => { throw new Error('Sign-in gates configuration'); },
  }));
  assert.equal(signedOut.status, 401);
  const unavailable = await handleTutorPost(request(body), fakeHttp({ configured: () => false }));
  assert.equal(unavailable.status, 503);
  assert.deepEqual(await unavailable.json(), { status: 'tutor_unavailable' });
  assert.equal(unavailable.headers.get('Cache-Control'), 'no-store');
});

test('Tutor POST forwards bounded history and maps quota to HTTP 429 with auth headers retained', async () => {
  const history = [{ question: 'What is stock?', answer: 'Goods held on one date.' }];
  let seen: TutorTurnInput | undefined;
  const fixtures = fakeHttp({
    run: async (userId, input) => {
      assert.equal(userId, 'user_fixture');
      seen = input;
      return { status: 'quota_exhausted', reason: 'account_daily' };
    },
  });
  const response = await handleTutorPost(request(JSON.stringify({ lessonId, question: 'Why?', history })), fixtures);
  assert.deepEqual(seen?.history, history);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('X-Auth-Fixture'), '1');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('Tutor POST forwards the pane summary and rejects the retired single Widget inputs key', async () => {
  const paneSummary = { panes: [], closed: [] };
  let seen: TutorTurnInput | undefined;
  const fixtures = fakeHttp({ run: async (_userId, input) => { seen = input; return { status: 'quota_exhausted', reason: 'account_daily' }; } });
  await handleTutorPost(request(JSON.stringify({ lessonId, question: 'Why?', paneSummary })), fixtures);
  assert.deepEqual(seen?.paneSummary, paneSummary);
  const retired = await handleTutorPost(request(JSON.stringify({ lessonId, question: 'Why?', widgetInputs: { statement: 'balance', compareYears: false } })), fakeHttp());
  assert.equal(retired.status, 400);
});

test('Lesson 2 route requires authentication and enforces quota before retrieval', async () => {
  const paneSummary = { panes: [{
    pane: 'top', view: 'live', changed: false, annotation: null, inputs: { scenarioId: 'delivery-2-apr-payment-30-mar' },
    selection: { kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset: 'delivery-31-mar-payment-2-apr' },
  }], closed: [] };
  const body = JSON.stringify({ lessonId: 'when-a-sale-counts', question: 'What if the customer pays first?', paneSummary });
  const actual = await POST(new NextRequest('https://not-a-configured-host.invalid/api/tutor', {
    method: 'POST', body, headers: { host: 'not-a-configured-host.invalid' },
  }));
  assert.equal(actual.status, 401);
  const quota = await handleTutorPost(request(body), fakeHttp());
  assert.equal(quota.status, 429);
  assert.equal((await quota.json()).status, 'quota_exhausted');
});
