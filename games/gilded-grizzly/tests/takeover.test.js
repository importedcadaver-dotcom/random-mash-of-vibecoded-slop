import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readTakeover,offerTakeover,stageTakeover,startDefense,commitDefense,settleDefense,defensePattern,serveDefense,yieldDefense,leaveDefense,clearDen,takeoverOpen,quietDefense} from '../dist/takeover.js';
const reload=x=>readTakeover(JSON.parse(JSON.stringify(x)));
const begin=mode=>startDefense(stageTakeover(readTakeover(),mode));
test('ordinary den starts calm, rare offer and opt-out have no time pressure',()=>{
 const start=readTakeover();
 assert.equal(offerTakeover(start).phase,'invite');
 assert.equal(offerTakeover(quietDefense(start,true)).phase,'rest');
 assert.equal(takeoverOpen(start),false);
});
test('four blanks lose the den; returning is explicit and persistent',()=>{
 let s=begin('loss');
 for(let i=0;i<4;i++){
  s=commitDefense(s);
  assert.equal(defensePattern(s),null);
  assert.equal(commitDefense(s),s);
  s=settleDefense(reload(s));
 }
 assert.equal(s.phase,'lost');
 assert.equal(s.outcome,'lost');
 assert.equal(commitDefense(s),s);
 assert.equal(serveDefense(s),s);
 s=leaveDefense(s);
 assert.equal(reload(s).phase,'departure');
 s=clearDen(s);
 assert.equal(s.phase,'closed');
 assert.equal(s.finishCount,1);
 assert.equal(s.outcome,'lost');
 assert.equal(offerTakeover(s),s);
});
test('a winning first or fourth roll gives one portion; feeding twice cannot replay it',()=>{
 for(const misses of [0,3]){
  let s=begin('loss');
  for(let i=0;i<misses;i++)s=settleDefense(commitDefense(s));
  s=settleDefense(reload(commitDefense({...s,practice:'win'})));
  assert.equal(s.phase,'rescue');
  assert.equal(s.rolls,misses+1);
  assert.equal(commitDefense(s),s);
  assert.equal(settleDefense(s),s);
  assert.equal(reload(s).phase,'rescue');
  s=serveDefense(s);
  assert.equal(s.outcome,'won');
  assert.equal(s.phase,'won');
  assert.equal(serveDefense(s),s);
 }
});
test('yield before or after a qualifying shape loses; never during recorded reveal',()=>{
 assert.equal(yieldDefense(stageTakeover(readTakeover(),'natural')).phase,'lost');
 const pending=commitDefense(begin('win'));
 assert.equal(yieldDefense(pending),pending);
 assert.equal(yieldDefense(settleDefense(pending)).phase,'lost');
});
test('side reducer never changes financial inputs or ordinary settled board',()=>{
 const wallet=Object.freeze({balance:'1000000000000000000000000',stake:7,honey:4,fed:5,honeyPips:9,paidStreak:3,pools:[1,2,3,4],workshop:{pressure:8},bonus:null,board:[1,2,3]});
 const update={...wallet,takeover:serveDefense(settleDefense(commitDefense(begin('win'))))};
 for(const [key,value] of Object.entries(wallet))assert.equal(update[key],value);
});

import {shouldOfferDefense,DEFENSE_WAIT} from '../dist/takeover.js';
test('natural takeover is gated at twelve minutes, does not stack or force an opt-out',()=>{
 const cfg={elapsed:DEFENSE_WAIT,available:true,guest:false,safe:true};
 const start=readTakeover();
 assert.equal(shouldOfferDefense(start,cfg),true);
 for(const x of [{elapsed:DEFENSE_WAIT-1},{available:false},{guest:true},{safe:false}]){
  assert.equal(shouldOfferDefense(start,{...cfg,...x}),false);
 }
 assert.equal(shouldOfferDefense(quietDefense(start,true),cfg),false);
 assert.equal(shouldOfferDefense(offerTakeover(start),cfg),false);
});

import {takesReels,declineInvitation} from '../dist/takeover.js';
test('an unsolicited den invitation leaves ordinary reels usable; Not now is not a loss',()=>{
 const invited=offerTakeover(readTakeover());
 assert.equal(takesReels(invited),false);
 assert.equal(takesReels(startDefense(invited)),true);
 const closed=declineInvitation(invited);
 assert.equal(closed.phase,'closed');
 assert.equal(closed.outcome,null);
 assert.equal(takesReels(closed),false);
});
