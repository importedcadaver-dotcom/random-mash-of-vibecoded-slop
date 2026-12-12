import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paidSpin,initial,illustrative} from '../dist/engine.js';
import {applyHoney,afterPaid,serveHoney,multiplier} from '../dist/honey-boost.js';
import {pickWords,recordWords,restoreWords} from '../dist/spoken.js';
import {DEN_WORDS} from '../dist/button-den-lines.js';
import {SCENES,sceneLine} from '../dist/button-scenes.js';
import {makeMind,readMind} from '../dist/button-mind.js';

test('feeding adds quarter steps; bulk changes wallet honey and goes past three times',()=>{
 const s={honey:10,fed:2,honeyPips:0};
 const first=serveHoney(s,1);assert.deepEqual(first,{amount:1,honey:9,fed:3,honeyPips:1});
 assert.equal(multiplier(first.honeyPips),1.25);
 const all=serveHoney(first,99);assert.deepEqual(all,{amount:9,honey:0,fed:12,honeyPips:10});
 assert.equal(multiplier(all.honeyPips),3.5);assert.equal(s.honey,10);
});
test('boost changes only the raw paid pattern and cannot make a different board',()=>{
 const s=initial(),r=paidSpin(s,Math.random,illustrative.full,0),b=applyHoney(r,4);
 assert.equal(b.boost,2);assert.equal(b.basePay,r.pay);assert.equal(b.honeyExtra,r.pay);
 assert.equal(b.gross,r.gross+r.pay);
 for(const k of ['board','bonus','grand','meter','pools','stake'])assert.deepEqual(b[k],r[k]);
});
test('profit, partial return and break-even preserve the run; zero alone clears it',()=>{
 assert.deepEqual(afterPaid({gross:21,stake:20},4,2),{honeyPips:4,paidStreak:3,broke:false});
 for(const gross of [1,19,20])assert.deepEqual(afterPaid({gross,stake:20},4,2),{honeyPips:4,paidStreak:3,broke:false});
 assert.deepEqual(afterPaid({gross:0,stake:20},4,2),{honeyPips:0,paidStreak:0,broke:true});
 assert.deepEqual(afterPaid({gross:0,stake:20},0,0),{honeyPips:0,paidStreak:0,broke:false});
});
test('v5 legacy unpaid wins recover at 1×; a pending v6 result keeps its exact awarded boost',()=>{
 const s=initial(), raw=paidSpin(s,Math.random,illustrative.arrow,-1),boosted=applyHoney(raw,3);
 assert.equal(applyHoney(raw,undefined).gross,raw.gross);
 const restored=JSON.parse(JSON.stringify({...s,pending:boosted,honeyPips:3}));
 assert.equal(restored.pending.gross,raw.gross*1.75);
 assert.equal(afterPaid(restored.pending,restored.honeyPips,0).honeyPips,3);
});
test('spoken lines do not repeat after reload until the current pool is exhausted',()=>{
 const base=makeMind(1000);let next=base;const uttered=new Set();
 for(let i=0;i<new Set([...SCENES.tap,...DEN_WORDS.tap]).size;i++){
  const line=sceneLine('tap',next);assert.equal(uttered.has(line),false);uttered.add(line);
  next=readMind(JSON.parse(JSON.stringify({...next,spoken:recordWords(next.spoken,line)})));
 }
 assert.equal(uttered.has(sceneLine('tap',next)),true);
});
test('after all lines are known, prefer the least-repeated one, then the oldest',()=>{
 let words=[];for(const word of ['a','b','c','a','b'])words=recordWords(words,word);
 assert.equal(pickWords(['a','b','c'],restoreWords(words)),'c');
 assert.equal(pickWords(['a','b','c','d'],restoreWords(words)),'d');
});
