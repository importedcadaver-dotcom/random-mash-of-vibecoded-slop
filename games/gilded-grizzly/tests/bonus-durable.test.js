import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CLOVER,initial,makeBonus,freeSpin,illustrative} from '../dist/engine.js';
import {validPendingFree,settleCommittedFree,closeExhaustedFree} from '../dist/free-settlement.js';
import {accrueHold,chooseHold,commitHold,openHold,finishHold,HOLD_INTERVAL} from '../dist/hold-ticket.js';
import {inspectSave} from '../dist/save-integrity.js';

const roundTrip=s=>inspectSave(JSON.stringify(s));

test('reload can land on either side of final free spin and close bank + clover + last gift exactly once',()=>{
 const bonus={...makeBonus(10),left:1,paws:0,total:62.12,ran:9,paused:true};
 const board=illustrative.vertical.map((s,i)=>[2,4,8].includes(i)?CLOVER:s);
 const pendingFree={...freeSpin(bonus,undefined,board),cloverHoney:1};
 const start={...initial(),balance:'1000000000000000000000.13',bonus,pendingFree,stage:'bonus',
  honey:9,honeyPips:7,paidStreak:3};
 const restored=roundTrip(start).value;
 assert.equal(closeExhaustedFree(restored),null);
 const settled=settleCommittedFree(restored,true);
 assert.equal(settled.bonus.left,0);
 assert.equal(settled.bonus.total,69.12);
 assert.equal(settled.honey,10);
 assert.equal(settled.balance,start.balance);
 assert.equal(settleCommittedFree(settled,true),null);
 const closed=closeExhaustedFree(roundTrip(settled).value);
 assert.equal(closed.balance,'1000000000000000000069.25');
 assert.equal(closed.bonus,null);
 assert.equal(closed.honey,13);
 assert.equal(closed.belly,1);
 assert.deepEqual(closed.history,[{name:'Honey Pot Free Spins',gross:69.12,spent:0}]);
 assert.deepEqual(closed.last,{kind:'bonus',gross:69.12,stake:0});
 for(const k of ['paidStreak','honeyPips','stake','pools'])assert.deepEqual(closed[k],start[k]);
 assert.equal(closeExhaustedFree(roundTrip(closed).value),null);
});

test('a newly banked extension never closes early and its committed roll cannot be paid twice',()=>{
 const bonus={...makeBonus(10),left:1,ran:19,paws:6,total:4};
 const pendingFree=freeSpin(bonus,undefined,illustrative.extension);
 const start={...initial(),stage:'bonus',bonus,pendingFree};
 const out=settleCommittedFree(roundTrip(start).value,true);
 assert.equal(out.bonus.left,pendingFree.extensions*10);
 assert.equal(closeExhaustedFree(out),null);
 assert.equal(out.bonus.paused,true);
 assert.equal(out.bonus.ran,20);
 assert.equal(out.bonus.stake,10);
 assert.equal(out.bonus.total,pendingFree.bonus.total);
 assert.equal(roundTrip({...out,pendingFree}).kind,'invalid');
});

test('mismatched free spin fields do not settle or overwrite the protected source',()=>{
 const bonus={...makeBonus(10),left:1,ran:9,total:44.25};
 const pendingFree=freeSpin(bonus,undefined,illustrative.vertical);
 assert.equal(validPendingFree({...bonus,paused:true},pendingFree),true);
 for(const bad of [{...pendingFree,bonus:{...pendingFree.bonus,total:5000}},{...pendingFree,extensions:1},{...pendingFree,pay:77},{...pendingFree,cloverHoney:1}]){
  const save={...initial(),stage:'bonus',bonus,pendingFree:bad};
  assert.equal(roundTrip(save).kind,'invalid');
  assert.equal(settleCommittedFree(save,true),null);
 }
});

test('Hold Ticket reload retains selection and rejects malformed or conflicting pending transactions',()=>{
 let h;
 for(let i=0;i<HOLD_INTERVAL;i++)h=accrueHold(h,{stake:10});
 h=openHold(h,()=>0);
 h=chooseHold(h,h.ticket.id,7);
 const preview=roundTrip({...initial(),hold:h}).value;
 assert.equal(preview.hold.ticket.pick,7);
 assert.deepEqual(openHold(preview.hold,()=>{throw new Error('no board redraw');}).ticket.first,h.ticket.first);
 const committed=commitHold(preview.hold,h.ticket.id,preview.hold.ticket.pick,()=>0);
 assert.equal(roundTrip({...initial(),hold:committed}).kind,'ready');
 assert.equal(roundTrip({...initial(),hold:committed,stage:'bonus',bonus:makeBonus(10)}).kind,'invalid');
 const malformed=structuredClone(committed);malformed.ticket.final[7]=2;
 assert.equal(roundTrip({...initial(),hold:malformed}).kind,'invalid');
 const won=finishHold(roundTrip({...initial(),hold:committed}).value);
 assert.equal(won.entry.gross,250);
 assert.equal(finishHold(roundTrip({...initial(),hold:won.hold,balance:won.balance}).value),null);
});
