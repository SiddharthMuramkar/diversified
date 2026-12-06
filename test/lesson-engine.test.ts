import assert from 'node:assert/strict';
import test from 'node:test';
import { applyEngineWrite, initialEngineProgress, parseEngineProgress, type LessonDefinition } from '../lib/lesson-engine';
import { initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';
import { engineLessons } from '../lib/engine-lessons';

const checkpoint = {
  question: 'What is left for the owners?',
  answers: [{ id: 'equity', text: 'Equity' }, { id: 'cash', text: 'Cash' }],
  reasons: [{ id: 'difference', text: 'Assets minus liabilities' }, { id: 'total', text: 'Total assets' }],
  correct: { answer: 'equity', reason: 'difference' },
  hint: 'Subtract what is owed.',
};
const idea = {
  id: 'ownership', title: 'What belongs to owners?', label: 'Ownership',
  explanation: ['Subtract what the business owes from what it owns.'],
  widget: { kind: 'balance-stack', title: 'Financing an oven', setup: 'The bakery buys an oven.', cost: 100,
    loan: { min: 0, max: 100, step: 10, initial: 60 } }, checkpoint,
} as const;
const lesson: LessonDefinition = {
  id: 'test', version: 1, ideas: [idea, { ...idea, id: 'next' }],
  review: { title: 'Review', paragraphs: [] },
};

test('a learner must give the correct answer and reason before reaching the next Key idea', () => {
  const initial = initialEngineProgress(lesson);
  const inputs = { loan: 70 };
  const wrong = applyEngineWrite(lesson, initial, { ideaId: 'ownership', inputs, answer: 'equity', reason: 'total' });
  assert.deepEqual(wrong, { revision: 1, currentIdeaId: 'ownership', ideas: { ownership: { inputs, attempts: 1 } } });

  const passed = applyEngineWrite(lesson, wrong!, { ideaId: 'ownership', inputs, answer: 'equity', reason: 'difference' });
  assert.deepEqual(passed, { revision: 2, currentIdeaId: 'next', ideas: { ownership: { inputs, attempts: 2 } } });

  const done = applyEngineWrite(lesson, passed!, { ideaId: 'next', inputs, answer: 'equity', reason: 'difference' });
  assert.equal(done?.currentIdeaId, null);
  assert.deepEqual(parseEngineProgress(lesson, JSON.parse(JSON.stringify(done))), done);
});

test('every authored Widget accepts only a complete snapshot of its own controls', () => {
  const widgets = engineLessons.flatMap(({ ideas }) => ideas.map(({ widget }) => widget));
  assert.equal(widgets.length, 44);
  for (const widget of widgets) {
    const inputs = initialWidgetInputs(widget);
    assert.deepEqual(parseWidgetInputs(widget, inputs), inputs, widget.title);
    assert.equal(parseWidgetInputs(widget, { ...inputs, unexpected: 1 }), null, widget.title);
    for (const key of Object.keys(inputs)) {
      const incomplete = { ...inputs };
      delete incomplete[key];
      assert.equal(parseWidgetInputs(widget, incomplete), null, widget.title);
      assert.equal(parseWidgetInputs(widget, { ...inputs, [key]: true }), null, widget.title);
    }
    assert.ok(widget.title.length <= 50, widget.title);
  }
});
