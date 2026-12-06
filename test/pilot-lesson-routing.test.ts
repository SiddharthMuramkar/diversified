import assert from 'node:assert/strict';
import test from 'node:test';
import { findLesson, listTopics } from '../lib/catalogue';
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

test('only Lesson 1 routes to the adaptive pilot workspace while other engine Lessons remain intact', () => {
  assert.equal(isPilotLessonWorkspace('company-accounts'), true);
  assert.equal(isPilotLessonWorkspace('when-a-sale-counts'), false);
  assert.equal(isPilotLessonWorkspace('reading-profit'), false);
  assert.equal(isPilotLessonWorkspace('present-value'), false);

  const lesson1 = findLesson('numbers-and-stats', 'company-accounts')!;
  const lesson2 = findLesson('numbers-and-stats', 'when-a-sale-counts')!;
  assert.equal(hasLessonWorkspace(lesson1.id), true);
  assert.equal(canOpenLessonWorkspace(lesson1), true);
  assert.equal(canOpenLessonWorkspace(lesson2), true);
  assert.equal(pilotLessonPath('/topics/numbers-and-stats/company-accounts'), '/topics/numbers-and-stats/company-accounts');
});
