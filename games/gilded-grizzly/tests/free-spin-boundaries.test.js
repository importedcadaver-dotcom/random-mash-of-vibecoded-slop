import test from 'node:test';
import assert from 'node:assert/strict';
import {PAW,freeSpin,makeBonus,illustrative} from '../dist/engine.js';
import {inspectSave} from '../dist/save-integrity.js';
const zero=Array.from({length:15},(_,i)=>i%5+(Math.floor(i/5)%2)*5);
const pawBoard=n=>zero.map((x,i)=>i<n?PAW:x);
test('every free-spin Pawprint boundary, including multiple extensions, has the original payoff',()=>{
 for(let before=0;before<7;before++)for(let n=0;n<=15;n++){
  const b={...makeBonus(50),left:1,paws:before,paused:true};
  const r=freeSpin(b,undefined,pawBoard(n));
  assert.equal(r.paws,n);
  assert.equal(r.extensions,Math.floor((before+n)/7));
  assert.equal(r.bonus.left,r.extensions*10);
  assert.equal(r.bonus.paws,(before+n)%7);
  assert.equal(r.bonus.paused,true);
 }
});
test('committed free-spin snapshot keeps its earning stake and exact subtotal across JSON',()=>{
 const stake='100000000000000000000000000001';
 const r=freeSpin({...makeBonus(stake),left:1,paws:6},undefined,illustrative.extension);
 const stored=JSON.stringify({v:1,stake:5,balance:1000,pools:[0,0,0,0],bonus:{...makeBonus(stake),left:1,paws:6},pendingFree:r});
 const saved=inspectSave(stored).value;
 assert.equal(saved.pendingFree.bonus.stake,stake);
 assert.deepEqual(saved.pendingFree.bonus,r.bonus);
 assert.deepEqual(saved.pendingFree.board,r.board);
 assert.ok(saved.pendingFree.extensions);
});
