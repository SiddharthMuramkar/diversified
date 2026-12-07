import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parsePreparedRequest, initialPreparedView, applyPreparedRequest, editPreparedView, acceptPreparedOffer} from '../lib/pilot/prepared-request';
import {TUTOR_LESSON2_ID, TUTOR_LESSON_ID} from '../lib/tutor/corpus';
const composition = {kind:'composed',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset:'delivery-31-mar-payment-2-apr',blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},{kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]}]};
test('approved composition is scoped and late changes are offered preserving current inputs',()=>{
 const request=parsePreparedRequest(TUTOR_LESSON2_ID,composition);
 assert.ok(request); assert.equal(request.kind,'composed');
 assert.equal(parsePreparedRequest(TUTOR_LESSON_ID,composition),null);
 const edited=editPreparedView(initialPreparedView(TUTOR_LESSON2_ID),{scenarioId:'delivery-2-apr-payment-30-mar'});
 const offered=applyPreparedRequest(edited,request);
 assert.deepEqual(offered.inputs,edited.inputs); assert.deepEqual(offered.offer,request);
 assert.equal(acceptPreparedOffer(offered).selection.kind,'composed');
 assert.deepEqual(acceptPreparedOffer(offered).inputs,{scenarioId:'delivery-31-mar-payment-2-apr'});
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
 for(const invalid of variants) assert.equal(parsePreparedRequest(TUTOR_LESSON2_ID,invalid),null);
 const initial=initialPreparedView(TUTOR_LESSON2_ID);
 const closed={...initial,closed:true};
 const invalid=applyPreparedRequest(closed,null);
 assert.equal(invalid.closed,true);
 assert.deepEqual(invalid.inputs,initial.inputs);
 const offered=applyPreparedRequest(closed,parsePreparedRequest(TUTOR_LESSON2_ID,composition));
 assert.equal(offered.status,'offered');
 assert.equal(offered.closed,true);
});
