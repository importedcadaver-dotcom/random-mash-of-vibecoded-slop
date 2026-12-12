import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceOffer,readOffer,PERIPHERAL,spokenGroup,reelVoiceKey,returnVoiceKey,tapResponse,roundVoicePhase,voicePace} from '../dist/button-peripheral.js';
import {makeMind,notice} from '../dist/button-mind.js';
import {recordWords} from '../dist/spoken.js';

test('original Button dialogue is distinct and scores only observable cases',()=>{
 const lines=Object.values(PERIPHERAL).flat();
 assert.ok(new Set(lines).size>=105);
 assert.equal(lines.length,new Set(lines).size);
 assert.ok(lines.every(x=>x.length<=160&&x.length>2));
 assert.equal(reelVoiceKey(['pinecone','brc']),'visibleBear');
 assert.equal(reelVoiceKey(['cone','berry']),'visibleOther');
 assert.equal(reelVoiceKey(['wild','paw']),'visibleWild');
 assert.equal(reelVoiceKey(['berry','paw']),'visiblePaw');
 assert.equal(returnVoiceKey({gross:0,stake:5}),'blank');
 assert.equal(returnVoiceKey({gross:3,stake:5}),'partial');
 assert.equal(returnVoiceKey({gross:5,stake:5}),'even');
 assert.equal(returnVoiceKey({gross:6,stake:5}),'profit');
});
test('old transcript and reload still rotate exact text without repetition',()=>{
 let m=makeMind();
 const lines=PERIPHERAL.visibleFish.slice(),first=spokenGroup('visibleFish',m);
 m.spoken=recordWords(m.spoken,first);m=JSON.parse(JSON.stringify(m));
 assert.notEqual(spokenGroup('visibleFish',m),first);
 assert.ok(lines.includes(spokenGroup('visibleFish',m)));
});
test('a visible offer skips, a hidden offer does not, and no remains no',()=>{
 const earned=advanceOffer(readOffer(), 'earn'), displayed=advanceOffer(earned,'ask');
 assert.ok(displayed.asked);
 assert.equal(displayed.id,earned.id);
 assert.equal(advanceOffer(earned,'spin').kind,'none');
 assert.equal(advanceOffer(displayed,'spin').kind,'skip');
 assert.equal(advanceOffer(displayed,'refuse').kind,'refuse');
 assert.equal(advanceOffer(readOffer(null,true),'spin').kind,'skip');
});
test('a deferral survives new payout/spins and reload until actual feeding',()=>{
 const later=advanceOffer(advanceOffer(readOffer(),'earn'),'later');
 let v=JSON.parse(JSON.stringify(later));
 v=advanceOffer(advanceOffer(v,'spin'),'earn');
 assert.deepEqual(v,later);
 v=advanceOffer(v,'feed');
 assert.equal(v.kind,'feed');
 assert.equal(v.lastAnswer,'feed');
 assert.equal(notice(makeMind(),'skip',{},2).lastOffer,'skip');
});
test('tap sequence becomes quiet without restarting held props',()=>{
 const first=tapResponse(null,1,true),second=tapResponse(first.next,2,true),third=tapResponse(second.next,3,true);
 assert.equal(first.key,'tapBusy');assert.equal(second.key,'tapBusy');assert.equal(third.key,'');
 assert.equal(tapResponse(third.next,5000).key,null);
 assert.equal(tapResponse(tapResponse(null,5).next,6).key,'tapAgain');
});
test('50 rounds schedule only one ordinary caption opportunity each and use silence',()=>{
 const visits=Array.from({length:50},(_,i)=>roundVoicePhase(i+1));
 assert.ok(visits.filter(x=>x==='none').length>=15);
 assert.ok(visits.every(x=>['none','start','turn','settled'].includes(x)));
});

test('pacing mode only changes incidental caption frequency, with safe defaults',()=>{
 const count=(pace)=>Array.from({length:60},(_,i)=>roundVoicePhase(i,pace)).filter(x=>x!=='none').length;
 assert.ok(count('quiet')<count('normal'));
 assert.ok(count('normal')<count('chatty'));
 assert.equal(voicePace('corrupt'),'normal');
 assert.equal(count('corrupt'),count('normal'));
});
