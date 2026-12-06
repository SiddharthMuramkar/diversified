import assert from 'node:assert/strict';
import test from 'node:test';
import { findEngineLesson } from '../lib/engine-lessons';
import { applyEngineWrite, initialEngineProgress, initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';
import { prepareEngineTutorQuestion } from '../lib/server/engine-tutor';


test('Where Cash Goes accepts its four Widget inputs and reaches Review only after the Checkpoints', () => {
  const lesson = findEngineLesson('where-cash-goes');
  assert.ok(lesson);
  assert.equal(lesson.ideas.length, 4);

  let progress = initialEngineProgress(lesson);
  for (const idea of lesson.ideas) {
    assert.equal(progress.currentIdeaId, idea.id);
    const inputs = initialWidgetInputs(idea.widget);
    assert.deepEqual(parseWidgetInputs(idea.widget, inputs), inputs);
    assert.equal(parseWidgetInputs(idea.widget, { ...inputs, unexpected: 20 }), null);

    const wrong = idea.checkpoint.reasons.find(({ id }) => id !== idea.checkpoint.correct.reason);
    assert.ok(wrong);
    const retry = applyEngineWrite(lesson, progress, {
      ideaId: idea.id, inputs, answer: idea.checkpoint.correct.answer, reason: wrong.id,
    });
    assert.ok(retry);
    assert.equal(retry.currentIdeaId, idea.id);
    const passed = applyEngineWrite(lesson, retry, { ideaId: idea.id, inputs, ...idea.checkpoint.correct });
    assert.ok(passed);
    progress = passed;
  }

  assert.equal(progress.currentIdeaId, null);
});

test('Tutor grounds a question in the selected second-shop spend and the frozen Trent report', () => {
  const request = {
    questionId: 'f9311b3a-0ed2-4f2d-b6a5-b579744e82ca',
    lessonId: 'where-cash-goes',
    version: 2,
    ideaId: 'spend-on-the-future',
    widgetValues: { shop: 60_000 },
    question: 'What happens to profit if I spend this much?',
  };
  const tutor = prepareEngineTutorQuestion(request);
  assert.ok(tutor);
  assert.match(tutor.fallback, /Closing cash is ₹70,000/);
  assert.match(tutor.fallback, /Net profit this year ₹77,000/);
  assert.match(tutor.instructions, /Trent.*PDF p\. 215/);
  assert.equal(prepareEngineTutorQuestion({ ...request, widgetValues: { shop: 61_000 } }), null);
});
