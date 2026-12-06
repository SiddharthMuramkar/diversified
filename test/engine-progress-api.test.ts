import assert from 'node:assert/strict';
import test from 'node:test';
import { findEngineLesson } from '../lib/engine-lessons';
import { initialWidgetInputs } from '../lib/lesson-engine';
import { createEngineProgressHandler } from '../lib/server/engine-progress-api';

const reviewUrl = 'https://example.com/api/progress/lessons/company-accounts';
const reviewContext = { params: Promise.resolve({ lessonId: 'company-accounts' }) };

test('Lesson progress requires the learner to sign in before accessing the store', async () => {
  const handle = createEngineProgressHandler({
    getViewer: async () => null,
    openStore: () => assert.fail('An anonymous request reached the progress store'),
  });
  for (const method of ['GET', 'PUT', 'POST']) {
    const response = await handle(new Request(reviewUrl, { method }), reviewContext);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  }
});

test('the progress API only opens registered engine Lessons', async () => {
  const handle = createEngineProgressHandler({
    getViewer: async () => ({ id: 'learner' }),
    openStore: () => assert.fail('An unknown Lesson reached the progress store'),
  });
  const response = await handle(new Request('https://example.com/api/progress/lessons/present-value'), {
    params: Promise.resolve({ lessonId: 'present-value' }),
  });
  assert.equal(response.status, 404);
});

test('input saves reject Checkpoint choices, other versions, and unknown Widget inputs', async (context) => {
  context.mock.property(process, 'env', { ...process.env, VERCEL_ENV: 'preview' });
  const handle = createEngineProgressHandler({
    getViewer: async () => ({ id: 'learner' }),
    openStore: () => assert.fail('Invalid progress reached the store'),
  });
  const lesson = findEngineLesson('company-accounts');
  assert.ok(lesson);
  const idea = lesson.ideas[0];
  const update = { version: lesson.version, revision: 0, ideaId: idea.id, inputs: initialWidgetInputs(idea.widget) };
  for (const body of [
    { ...update, ...idea.checkpoint.correct },
    { ...update, version: lesson.version + 1 },
    { ...update, inputs: { ...update.inputs, unknown: 1 } },
  ]) {
    const response = await handle(new Request(reviewUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }), reviewContext);
    assert.equal(response.status, 400);
  }
});
