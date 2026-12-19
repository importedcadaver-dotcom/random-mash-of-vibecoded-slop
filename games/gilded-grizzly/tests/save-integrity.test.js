import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial} from '../dist/engine.js';
import {inspectSave,writeGuard} from '../dist/save-integrity.js';
test('fresh device differs from malformed or unknown save',()=>{
 assert.equal(inspectSave(null).kind,'empty');
 for(const x of ['', '[', '{}', JSON.stringify({...initial(),stake:0}),JSON.stringify({...initial(),pools:[1]})])assert.equal(inspectSave(x).kind,'invalid');
});
test('accept V9 large exact values and preserve keys',()=>{
 const s={...initial(),balance:'1'+'0'.repeat(400),mind:{spoken:[['hello',1]]},den:{cone:'mat'},honeyPips:24};
 assert.deepEqual(inspectSave(JSON.stringify(s)),{kind:'ready',value:s});
});
test('refuse protected or known stale overwrites',()=>{
 assert.equal(writeGuard({loaded:'old',current:'new'}),'newer');
 assert.equal(writeGuard({loaded:'bad',current:'bad',protectedSave:true}),'protected');
 assert.equal(writeGuard({loaded:null,current:null}),'write');
});

import {claimWriter} from '../dist/save-integrity.js';
test('writer authority excludes a second live tab and releases on close',async()=>{
 let holder=false;const manager={async request(name,options,callback){
  assert.equal(options.mode,'exclusive');assert.equal(options.ifAvailable,true);
  if(holder)return callback(null);
  holder=true;try{await callback({name});}finally{holder=false;}
 }};
 const seen=[];const a=claimWriter(manager,x=>seen.push(x));
 const b=claimWriter(manager,x=>seen.push(x));
 assert.deepEqual(seen,['writer','read-only']);b();a();await Promise.resolve();await Promise.resolve();
 const c=claimWriter(manager,x=>seen.push(x));assert.equal(seen.at(-1),'writer');c();
});
test('unsupported and denied lock APIs retain guarded local saving fallback',async()=>{
 const seen=[];claimWriter(null,x=>seen.push(x));
 claimWriter({request(){return Promise.reject(new Error('disabled'));}},x=>seen.push(x));
 await Promise.resolve();await Promise.resolve();
 assert.deepEqual(seen,['fallback','fallback']);
});

import {makeBonus,freeSpin,paidSpin,illustrative} from '../dist/engine.js';
test('valid committed paid and free transactions migrate without normalization or side effects',()=>{
 const base=initial(),r=paidSpin(base,undefined,illustrative.vertical,-1);
 const first={...base,stage:'paid',pending:r};
 assert.deepEqual(inspectSave(JSON.stringify(first)).value,first);
 const running={...makeBonus(10),paws:6};
 const free=freeSpin(running,undefined,illustrative.extension);
 const second={...base,stage:'bonus',bonus:running,pendingFree:free};
 assert.deepEqual(inspectSave(JSON.stringify(second)).value,second);
});
test('damaged pending transactions and corrupt boards remain unreadable, and are never settled',()=>{
 const base=initial(),r=paidSpin(base,undefined,illustrative.vertical,-1);
 for(const s of [
  {...base,board:[100]},
  {...base,stage:'paid'},
  {...base,stage:'paid',pending:{...r,board:[0]}},
  {...base,stage:'ready',pending:r},
  {...base,bonus:{...makeBonus(10),paws:9}},
  {...base,pendingFree:{board:r.board,bonus:makeBonus(10)}}
 ])assert.equal(inspectSave(JSON.stringify(s)).kind,'invalid');
});

test('corrupt settlement display records are protected before any receipt renderer can crash',()=>{
 const base=initial(), r=paidSpin(base,undefined,illustrative.vertical,-1);
 const clean={...base,last:{...r,kind:'paid'},history:[{name:'Tree Climb',gross:r.gross,spent:r.stake,result:r}]};
 assert.equal(inspectSave(JSON.stringify(clean)).kind,'ready');
 for(const bad of [
  {...clean,last:{gross:'not money',stake:5}},
  {...clean,history:[null]},
  {...clean,history:[{name:'Bad award',gross:5,spent:5,result:{meter:5,tier:999}}]},
  {...clean,last:{...r,pattern:{...r.pattern,symbol:999}}},
  {...clean,stage:'paid',pending:{...r,tier:999,meter:0}},
 ])assert.equal(inspectSave(JSON.stringify(bad)).kind,'invalid');
});
