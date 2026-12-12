import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HOLD_INTERVAL,readHold,accrueHold,openHold,commitHold,holdPending,finishHold} from '../dist/hold-ticket.js';
import {bestPattern,drawBoard,initial,illustrative,POT,CLOVER,WILD} from '../dist/engine.js';
import {exact,inputWhole,sub} from '../dist/wide-number.js';

const saved=x=>JSON.parse(JSON.stringify(x));
function earn(stake){let h=null;for(let i=0;i<HOLD_INTERVAL;i++)h=accrueHold(h,{stake});return h;}

test('only ordinary settled rolls progress; one ticket snapshots the exact earning stake',()=>{
 const huge=inputWhole('1e400');
 let h=readHold();
 for(let i=0;i<24;i++)h=accrueHold(h,{stake:10,gross:i%2?0:2});
 assert.equal(h.progress,24);
 assert.equal(h.ticket,null);
 h=accrueHold(accrueHold(h,{stake:10,charged:true}),{stake:10,cheated:true});
 assert.equal(h.ticket,null);
 h=readHold(saved(accrueHold(h,{stake:huge,gross:0})));
 assert.equal(h.progress,0);
 assert.equal(h.ticket.stake,huge);
 for(let i=0;i<40;i++)h=accrueHold(h,{stake:50});
 assert.equal(h.progress,24);
 assert.equal(h.ticket.stake,huge);
});

test('preview survives dismissal/reload, hold redraws exactly fourteen, and a second commit is rejected',()=>{
 const original=earn(10),first=openHold(original,()=>0);
 assert.deepEqual(openHold(saved(first),()=>{throw Error('no reroll allowed');}),first);
 for(let i=0;i<15;i++){
  let calls=0;
  const pending=commitHold(first,first.ticket.id,i,()=>{calls++;return .99;});
  assert.equal(calls,14);
  assert.equal(pending.ticket.final[i],first.ticket.first[i]);
  for(let j=0;j<15;j++)if(j!==i)assert.notEqual(pending.ticket.final[j],first.ticket.first[j]);
  assert.equal(commitHold(saved(pending),pending.ticket.id,i,()=>0),null);
 }
 assert.equal(commitHold(first,first.ticket.id+1,1,()=>0),null);
 assert.equal(commitHold(first,first.ticket.id,-1,()=>0),null);
});

test('recovered Hold settlement credits the exact base award once, never modifying the ordinary run',()=>{
 const stake=inputWhole('1e400');
 const state={...initial(),balance:'1099.81',stake:10,honey:8,honeyPips:22,paidStreak:3,workshop:{pressure:12},hold:earn(stake)};
 state.hold.ticket={...state.hold.ticket,first:[...illustrative.vertical],held:5,final:[...illustrative.vertical]};
 assert.equal(holdPending(state.hold),true);
 const out=finishHold(saved(state)),result={...state,...out};
 assert.equal(out.entry.spent,0);
 assert.equal(out.entry.result.baseStake,stake);
 assert.equal(out.entry.result.held,5);
 assert.equal(exact(out.entry.gross),exact(bestPattern(illustrative.vertical,stake).pay));
 assert.equal(exact(sub(out.balance,state.balance)),exact(out.entry.gross));
 for(const k of ['stage','stake','workshop','honey','honeyPips','pools','paidStreak','bonus'])assert.deepEqual(result[k],state[k]);
 assert.equal(finishHold(saved(result)),null);
});

test('full board gets base shape only; special-only and blank boards are zero',()=>{
 for(const board of [[...illustrative.loss],Array(15).fill(POT),Array(15).fill(CLOVER),Array(15).fill(WILD),Array(15).fill(0)]){
  const hold=earn(10);hold.ticket={...hold.ticket,first:[...board],held:0,final:[...board]};
  const x=finishHold({balance:20,hold});
  if(board.every(n=>n===0)){assert.equal(x.entry.gross,250);assert.equal(x.entry.result.pattern.name,'Full board (base shape)');}
  else assert.equal(x.entry.gross,0);
 }
});

test('old and malformed ticket records cannot create payouts or alter a preview',()=>{
 assert.deepEqual(readHold(undefined),{progress:0,serial:0,ticket:null});
 const t=openHold(earn(10),()=>0);t.ticket={...t.ticket,held:0,final:drawBoard(()=>.99)};
 const repaired=readHold(t);
 assert.equal(holdPending(repaired),false);
 assert.equal(finishHold({balance:123,hold:repaired}),null);
 assert.deepEqual(repaired.ticket.first,Array(15).fill(0));
});
