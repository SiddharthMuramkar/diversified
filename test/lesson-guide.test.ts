import assert from 'node:assert/strict';
import test from 'node:test';
import { lessonSteps, presentValueStepLabels } from '../lib/lesson';
import { lessonGuideIntro, lessonGuideParts, lessonGuideReview } from '../lib/lesson-guide';

test('the shared guide explains Key ideas, a required Checkpoint and the review', () => {
  assert.match(lessonGuideIntro, /Key ideas one at a time/);
  assert.match(lessonGuideReview, /Each Key idea ends with a Checkpoint\. Answer it correctly to move on\./);
  assert.match(lessonGuideReview, /ends with a review/);
});

test('the present-value workspace retains its four progress labels in order', () => {
  assert.deepEqual(presentValueStepLabels.map(({ id }) => id), lessonSteps.filter((step) => step !== 'review'));
  assert.deepEqual(presentValueStepLabels.map(({ name }) => name), ['Goal', 'Example', 'Experiment', 'Checkpoint']);
});

test('a Lesson has two parts: the Tutor, then the Widgets', () => {
  assert.deepEqual(lessonGuideParts.map(({ title }) => title), ['The Tutor explains', 'You move the Widgets']);
});
