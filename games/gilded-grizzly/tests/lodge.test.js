import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MOMENTS} from '../dist/button.js';
import {SYMBOLS,initial} from '../dist/engine.js';
import {KEEPSAKES,addKeepsake,tapMoment,summarize,FAMILY_NOTES} from '../dist/lodge.js';
test('tap a sleepy, upset or playful Button and get different pose and words',()=>{
 assert.equal(tapMoment('nap',0),'tapSleep');
 assert.equal(tapMoment('blanket',3),'tapSleep');
 assert.equal(tapMoment('huffy',0),'tapMad');
 assert.equal(tapMoment('idle',0),'tap');
 assert.equal(new Set(['tap','tapSleep','tapMad'].map(k=>MOMENTS[k].pose)).size,3);
});
test('keepsakes are idempotent, independent of the cabinet economy and survive serialization',()=>{
 const state=initial();
 let collection=[];
 for(const key of Object.keys(KEEPSAKES))collection=addKeepsake(collection,key);
 assert.equal(addKeepsake(collection,'tap'),collection);
 assert.equal(addKeepsake(collection,'typo'),collection);
 assert.deepEqual(JSON.parse(JSON.stringify(collection)),collection);
 assert.deepEqual(state,initial());
});
test('refusal differs from delaying, waiting, and feeding',()=>{
 const moments=['later','refuse','waiting','feed'];
 assert.equal(new Set(moments.map(k=>MOMENTS[k].pose)).size,moments.length);
 assert.equal(new Set(moments.flatMap(k=>MOMENTS[k].lines)).size,moments.flatMap(k=>MOMENTS[k].lines).length);
 assert.ok(new Set(Object.values(MOMENTS).flatMap(m=>m.lines)).size>=175);
});
test('recent spin log counts completed bonus records without creating a stake',()=>{
 assert.deepEqual(summarize([{gross:7,spent:10},{gross:0,spent:10},{gross:12.5,spent:0}]),{won:19.5,spent:20,net:-.5});
});
test('bear field guide includes all adult and cub species exactly once',()=>{
 const ids=FAMILY_NOTES.flatMap(([adult,cub])=>[adult,cub]).sort();
 assert.deepEqual(ids,SYMBOLS.filter(s=>['adult','cub'].includes(s.type)).map(s=>s.id).sort());
});
