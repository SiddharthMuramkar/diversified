import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findLesson,
  listTopics,
  nextAvailableLesson,
  previousAndNext,
} from '../lib/catalogue';
import {
  canOpenLessonWorkspace,
  hasLessonWorkspace,
  isPilotLessonWorkspace,
} from '../lib/lesson-workspaces';
import { pilotLessonPath } from '../lib/pilot-lesson-path';

test('Lesson 1 catalogue metadata reflects Trent and DMart without disturbing catalogue order or non-pilot Lessons', () => {
  const topics = listTopics();
  assert.equal(topics.length, 5);

  const lesson1 = findLesson('numbers-and-stats', 'company-accounts');
  assert.ok(lesson1);
  assert.equal(lesson1.number, 1);
  assert.equal(lesson1.status, 'Available');
  assert.equal(lesson1.title, "What do a company's accounts tell you?");
  assert.equal(lesson1.goals.length, 3);
  assert.equal(lesson1.keyIdeas.length, 4);

  const copy = [...lesson1.goals, ...lesson1.keyIdeas].join(' ');
  assert.doesNotMatch(copy, /Kiran Bakes/i);
  assert.match(copy, /Trent/);
});

test('Lesson 2 catalogue metadata reflects Trent, cutoff timing, cost matching and over-time contracts while keeping route and order', () => {
  const lesson1 = findLesson('numbers-and-stats', 'company-accounts')!;
  const lesson2 = findLesson('numbers-and-stats', 'when-a-sale-counts');
  const lesson3 = findLesson('numbers-and-stats', 'reading-profit')!;

  assert.ok(lesson2);
  assert.equal(lesson2.number, 2);
  assert.equal(lesson2.status, 'Available');
  assert.equal(lesson2.title, 'When does a sale count?');
  assert.equal(lesson2.goals.length, 3);
  assert.equal(lesson2.keyIdeas.length, 4);

  const copy = [...lesson2.goals, ...lesson2.keyIdeas].join(' ');
  assert.doesNotMatch(copy, /Kiran Bakes/i);
  assert.match(copy, /Trent/);
  assert.match(copy, /control/i);
  assert.match(copy, /receivable/i);
  assert.match(copy, /advance/i);
  assert.match(copy, /over time/i);

  assert.equal(nextAvailableLesson(lesson1)?.id, 'when-a-sale-counts');
  assert.equal(nextAvailableLesson(lesson2)?.id, 'reading-profit');
  assert.deepEqual(previousAndNext(lesson2), { previous: lesson1, next: lesson3 });
});

test('pilot Lessons 1 and 2 route to the adaptive pilot workspace while other engine Lessons remain intact', () => {
  assert.equal(isPilotLessonWorkspace('company-accounts'), true);
  assert.equal(isPilotLessonWorkspace('when-a-sale-counts'), true);
  assert.equal(isPilotLessonWorkspace('reading-profit'), false);
  assert.equal(isPilotLessonWorkspace('present-value'), false);

  const lesson1 = findLesson('numbers-and-stats', 'company-accounts')!;
  const lesson2 = findLesson('numbers-and-stats', 'when-a-sale-counts')!;
  assert.equal(hasLessonWorkspace(lesson1.id), true);
  assert.equal(hasLessonWorkspace(lesson2.id), true);
  assert.equal(canOpenLessonWorkspace(lesson1), true);
  assert.equal(canOpenLessonWorkspace(lesson2), true);
  assert.equal(pilotLessonPath('/topics/numbers-and-stats/company-accounts'), '/topics/numbers-and-stats/company-accounts');
  assert.equal(pilotLessonPath('/topics/numbers-and-stats/when-a-sale-counts'), '/topics/numbers-and-stats/when-a-sale-counts');
});
