import test from 'node:test';
import assert from 'node:assert/strict';
import {brassReceipt} from '../dist/brass-receipt.js';
test('brass flap distinguishes partial return and food without repricing',()=>{
 const r=Object.freeze({kind:'paid',stake:5,gross:4.38,pay:3.5,honeyExtra:.88,cloverHoney:1,pattern:{name:'Tree Climb'}});
 assert.deepEqual(brassReceipt(r),{entries:[['Pattern · Tree Climb','3.5'],['Honey Run','0.88']],gross:'4.38',spent:'5',net:'-0.62',food:'1',legacy:false});
 const empty=brassReceipt({kind:'paid',stake:5,gross:0,pay:0,cloverHoney:2});
 assert.equal(empty.gross,'0');assert.equal(empty.net,'-5');assert.equal(empty.food,'2');
});
test('huge and independent awards stay exact; a legacy gap or overlap is disclosed',()=>{
 const huge='1'+'0'.repeat(90);
 const r=brassReceipt({kind:'paid',stake:5,gross:huge,grand:huge});
 assert.equal(r.gross,huge);assert.equal(r.entries[1][0],'Grizzly Grand');
 assert.deepEqual(brassReceipt({kind:'paid',stake:2,gross:60,pay:10,meter:50},{meterName:'Mini Grizzly'}).entries,[['Pattern','10'],['Mini Grizzly','50']]);
 const legacy=brassReceipt({kind:'paid',stake:5,gross:7,pay:2});
 assert.equal(legacy.legacy,true);assert.deepEqual(legacy.entries.at(-1),['Other return · detail not recorded','5']);
 assert.equal(brassReceipt({kind:'paid',stake:5,gross:2,pay:7}).entries.length,0);
 assert.equal(brassReceipt({kind:'bonus',gross:5,stake:0}),null);
});
