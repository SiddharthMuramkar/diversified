import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acceptPreparedOffer, parsePreparedRequest, applyPreparedRequest, initialPreparedView, editPreparedView } from '../lib/pilot/prepared-request';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';

test('prepared request preserves edits and offers a different reviewed preset', () => {
  const request = parsePreparedRequest(TUTOR_LESSON_ID, {kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset:'cash'});
  assert.equal(request?.kind, 'prepared');
  const initial = initialPreparedView(TUTOR_LESSON_ID);
  const edited = editPreparedView(initial, {statement:'income',compareYears:true});
  const next = applyPreparedRequest(edited, request);
  assert.deepEqual(next.inputs, {statement:'income',compareYears:true});
  assert.deepEqual(next.offer, request);
  assert.equal(parsePreparedRequest(TUTOR_LESSON_ID, {...request, amount:10}), null);
});

test('repeat, close, reopen, acceptance and annotation preserve learner-owned work', () => {
  const initial = initialPreparedView(TUTOR_LESSON_ID);
  const edited = editPreparedView(initial, {statement:'balance',compareYears:true});
  const repeat = applyPreparedRequest(edited, initial.selection);
  assert.deepEqual(repeat.inputs, edited.inputs);
  const closed = {...repeat,closed:true};
  const offered = applyPreparedRequest(closed,initial.selection);
  assert.equal(offered.closed,true);
  assert.deepEqual(offered.offer,initial.selection);
  const accepted = acceptPreparedOffer(offered);
  assert.equal(accepted.closed,false);
  assert.deepEqual(accepted.inputs,edited.inputs);
  const annotation = parsePreparedRequest(TUTOR_LESSON_ID,{kind:'annotation',statement:'balance',line:'inventory',year:'2025'});
  const marked = applyPreparedRequest(accepted,annotation);
  assert.deepEqual(marked.annotation,annotation);
  assert.deepEqual(marked.inputs,accepted.inputs);
  const switched = editPreparedView(marked,{statement:'cash',compareYears:true});
  assert.equal(switched.annotation,null);
  assert.equal(applyPreparedRequest(switched,annotation).status,'ignored');
  assert.deepEqual(applyPreparedRequest(switched,null).inputs,switched.inputs);
});

test('equivalent approved selections ignore object property order and preserve current inputs', () => {
  const initial = initialPreparedView(TUTOR_LESSON_ID);
  const edited = editPreparedView(initial, {statement:'cash',compareYears:true});
  const reordered = initial.selection as Extract<typeof initial.selection,{kind:'prepared'}>;
  const request = {preset:reordered.preset,scenarioId:reordered.scenarioId,widgetId:reordered.widgetId,kind:reordered.kind};
  const repeated = applyPreparedRequest(edited,request as typeof initial.selection);
  assert.equal(repeated.offer,null);
  assert.deepEqual(repeated.inputs,edited.inputs);
});
