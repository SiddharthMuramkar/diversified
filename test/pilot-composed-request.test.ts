import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSelection, selectionsEqual} from '../lib/pilot/widget-selection';
import {TUTOR_LESSON2_ID, TUTOR_LESSON_ID} from '../lib/tutor/corpus';
const composition = {kind:'composed',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset:'delivery-31-mar-payment-2-apr',blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},{kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]}]};

test('an approved composition is scoped to Lesson 2 and block order matters',()=>{
 const selection=parseSelection(TUTOR_LESSON2_ID,composition);
 assert.ok(selection); assert.equal(selection.kind,'composed');
 assert.equal(parseSelection(TUTOR_LESSON_ID,composition),null);
 const reordered=parseSelection(TUTOR_LESSON2_ID,{...composition,blocks:[composition.blocks[1],composition.blocks[0]]});
 assert.ok(reordered);
 assert.ok(!selectionsEqual(selection,reordered));
});

test('rejects unapproved bindings, values, extra properties, duplicates and nested groups',()=>{
 const variants=[
  {...composition,amount:100},
  {...composition,blocks:[{kind:'event-order',input:'scenarioId',action:'mutate-state'},composition.blocks[1]]},
  {...composition,blocks:[composition.blocks[0],{kind:'readout',output:'receivable',unit:'₹ crore'}]},
  {...composition,blocks:[composition.blocks[0],{kind:'readout',output:'profit',unit:'₹'}]},
  {...composition,blocks:[composition.blocks[0],{kind:'readout',output:'receivable',unit:'₹',formula:'100'}]},
  {...composition,blocks:[composition.blocks[0],composition.blocks[1],composition.blocks[0]]},
  {...composition,blocks:[composition.blocks[0],{kind:'group',children:[composition.blocks[1]]}]},
  {...composition,blocks:Array(8).fill(composition.blocks[0])},
 ];
 for(const invalid of variants) assert.equal(parseSelection(TUTOR_LESSON2_ID,invalid),null);
});
