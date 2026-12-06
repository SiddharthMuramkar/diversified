import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getKiranMargin } from '../lib/accounting/margin-scenario';
import { formatRatio, ratioValue } from '../lib/accounting/ratios';
import { findEngineLesson } from '../lib/engine-lessons';
import { applyEngineWrite, initialEngineProgress, initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';
import { prepareEngineTutorQuestion } from '../lib/server/engine-tutor';

test('the bakery comparison removes size and keeps each year’s books together', () => {
  const current = getKiranMargin('ratio', { period: 'current', basis: 'rupees' });
  const prior = getKiranMargin('ratio', { period: 'prior', basis: 'per-hundred' });
  assert.deepEqual([current.numerator, current.denominator, current.financialYear], [80_000, 600_000, '2025–26']);
  assert.deepEqual([prior.numerator, prior.denominator, prior.financialYear], [50_000, 500_000, '2024–25']);
  assert.equal(formatRatio(ratioValue(prior.numerator, prior.denominator), 'percent'), '10%');
});

test('flour shifts gross profit while sales and production wages hold', () => {
  const starting = getKiranMargin('gross', { flour: 120_000 });
  const costly = getKiranMargin('gross', { flour: 180_000 });
  assert.deepEqual([starting.numerator, starting.denominator, starting.reference?.value], [360_000, 600_000, '60%']);
  assert.deepEqual([costly.numerator, costly.denominator], [300_000, 600_000]);
});

test('sales spread fixed shop costs while gross margin holds', () => {
  const slow = getKiranMargin('operating', { sales: 300_000 });
  const recorded = getKiranMargin('operating', { sales: 600_000 });
  const busy = getKiranMargin('operating', { sales: 900_000 });
  assert.deepEqual([slow.numerator, slow.reference?.value], [-60_000, '60%']);
  assert.deepEqual([recorded.numerator, recorded.denominator], [120_000, 600_000]);
  assert.deepEqual([busy.numerator, busy.denominator, busy.reference?.value], [300_000, 900_000, '60%']);
});

test('loan size moves net margin while operating margin holds', () => {
  const at = (loan: number) => getKiranMargin('net', { loan });
  assert.deepEqual([at(0).numerator, at(120_000).numerator, at(240_000).numerator], [90_000, 80_000, 70_000]);
  assert.deepEqual([at(0).reference?.value, at(360_000).reference?.value], ['20%', '20%']);
});

test('the Lesson accepts each Widget snapshot and requires both Checkpoint choices to reach Review', () => {
  const lesson = findEngineLesson('margins');
  assert.ok(lesson);
  assert.equal(lesson.ideas.length, 4);

  let progress = initialEngineProgress(lesson);
  for (const idea of lesson.ideas) {
    assert.equal(progress.currentIdeaId, idea.id);
    const inputs = initialWidgetInputs(idea.widget);
    assert.deepEqual(parseWidgetInputs(idea.widget, inputs), inputs);
    assert.equal(parseWidgetInputs(idea.widget, { ...inputs, unexpected: 1 }), null);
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

test('the Tutor captures the changed loan, its fixed operating margin and a scoped Cast comparison', () => {
  const request = {
    questionId: 'f9311b3a-0ed2-4f2d-b6a5-b579744e82ca',
    lessonId: 'margins',
    version: 1,
    ideaId: 'net-margin',
    widgetValues: { loan: 240_000 },
    question: 'Which margin changed at this loan size?',
  };
  const question = prepareEngineTutorQuestion(request);
  assert.ok(question);
  assert.match(question.fallback, /₹70,000.*11\.67%.*Operating margin is 20%.*₹20,000 at the same rate/);
  assert.match(question.instructions, /Hindustan Unilever: ₹10,652 cr divided by ₹64,468 cr = 16\.52%, PDF pp\. 184/);
  assert.match(question.instructions, /HDFC Bank: ₹79,219 cr divided by ₹3,09,972 cr = 25\.56%, PDF pp\. 472/);
  assert.equal(prepareEngineTutorQuestion({ ...request, widgetValues: { loan: 240_001 } }), null);
});
