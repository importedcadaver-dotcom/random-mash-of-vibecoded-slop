import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startConversation,speakDecision,honeyWindow,ordinaryPaidCue,bonusBoardCue} from '../dist/button-conversation.js';
import {advanceOffer,reconcileOffer,PERIPHERAL,spokenGroup} from '../dist/button-peripheral.js';
import {recordWords} from '../dist/spoken.js';
const base={hasHoney:true,offerKind:'pending',phase:'ready',now:6000,propActive:false,locked:false};
const say=(event,at=4000,prev=startConversation())=>speakDecision(prev,event,at);

test('earning honey does not expose or skip an offer before its conversation opens',()=>{
 const offer=advanceOffer(null,'earn');
 assert.equal(offer.asked,false);
 for(const phase of ['queued','resolving','bonus','practice'])assert.equal(honeyWindow({...base,phase}),false);
 assert.equal(honeyWindow({...base,propActive:true}),false);
 assert.equal(honeyWindow({...base,locked:true}),false);
 assert.equal(advanceOffer(offer,'spin').kind,'none');
 const win=say('special',4000);
 assert.equal(honeyWindow({...base,conversation:win.keep}),false);
 assert.equal(honeyWindow({...base,now:6800,conversation:win.keep}),true);
 assert.equal(advanceOffer(advanceOffer(offer,'ask'),'spin').kind,'skip');
});
test('tap response is readable when holding a prop; follow-up and prompt cannot jump it',()=>{
 const takesVape=say('prop',1000);
 assert.equal(speakDecision(takesVape.keep,'followup',1010).accepted,false);
 const tap=speakDecision(takesVape.keep,'tap',1500,{propActive:true});
 assert.equal(tap.accepted,true);
 assert.equal(speakDecision(tap.keep,'followup',2300).accepted,false);
 assert.equal(speakDecision(tap.keep,'ask',2300).accepted,false);
 assert.equal(speakDecision(tap.keep,'outcome',2390).accepted,false);
 assert.equal(honeyWindow({...base,conversation:tap.keep,now:2400}),false);
 assert.equal(honeyWindow({...base,conversation:tap.keep,now:3700}),true);
});
test('rare results can interrupt ordinary commentary; a tiny return cannot step on a direct answer',()=>{
 const turn=say('ambient',500),answer=say('answer',600,turn.keep);
 assert.equal(say('special',610,turn.keep).accepted,true);
 assert.equal(say('outcome',700,answer.keep).accepted,false);
 assert.equal(say('ambient',700,answer.keep).accepted,false);
 assert.equal(say('outcome',4000,answer.keep).accepted,true);
});
test('many eligible facts yield one accounting-correct paid cue and one free-round cue',()=>{
 assert.equal(ordinaryPaidCue({gross:0,stake:5,honeyBroke:true,cloverHoney:1,tier:-1},'settled','blank'),'cloverBreak');
 assert.equal(ordinaryPaidCue({gross:3,stake:5,tier:-1},'settled','partial'),'partial');
 assert.equal(ordinaryPaidCue({gross:8,stake:5,tier:-1,bonus:true},'settled','profit'),'');
 assert.equal(ordinaryPaidCue({gross:8,stake:5,tier:-1,charged:true},'start','profit'),'charge');
 assert.equal(bonusBoardCue({bonus:{paws:6},extensions:1,pawprints:2,cloverHoney:1,pattern:{}}),'more');
 assert.equal(bonusBoardCue({bonus:{paws:6},pawprints:1,cloverHoney:1,pattern:{}}),'pawLast');
});
test('save migration retains an actual deferral but clears unavailable or stale offers',()=>{
 const incoming=reconcileOffer(undefined,{prompt:true,mindAnswer:'later',hasHoney:true});
 assert.equal(incoming.kind,'later');
 assert.equal(advanceOffer(advanceOffer(JSON.parse(JSON.stringify(incoming)),'spin'),'earn').kind,'later');
 assert.equal(reconcileOffer(incoming,{prompt:true,hasHoney:false}).kind,'none');
 assert.equal(reconcileOffer(incoming,{prompt:false,hasHoney:true}).kind,'none');
 const refused=advanceOffer(incoming,'refuse');
 assert.equal(reconcileOffer(refused,{prompt:false,hasHoney:true}).lastAnswer,'refuse');
});
test('vape during regular play, held interruption, and honey handoff have independent lines',()=>{
 const mind={seen:0,spoken:[]},groups=['vapeMundane','vapeHeld','vapeHoney'];
 const lines=groups.flatMap(k=>PERIPHERAL[k]);
 assert.equal(new Set(lines).size,lines.length);
 const first=spokenGroup('vapeHeld',mind);
 mind.spoken=recordWords([],first);
 assert.notEqual(spokenGroup('vapeHeld',mind),first);
 assert.ok(PERIPHERAL.vapeHoney.includes(spokenGroup('vapeHoney',mind)));
});
