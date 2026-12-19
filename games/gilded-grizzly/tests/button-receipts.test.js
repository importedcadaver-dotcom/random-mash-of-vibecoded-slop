import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addBeat,readBeats,denCallback,DEFENSE_WORDS} from '../dist/button-receipts.js';
test('receipt trace is bounded, survives JSON and sanitizes old or invalid rows',()=>{
 let trace=[{kind:'bad',at:0,text:'old'},{kind:'voice',at:-9,text:'no'}];
 for(let i=0;i<26;i++)trace=addBeat(trace,'voice','spin','Look\nat that '+i,i);
 assert.equal(trace.length,20);
 assert.equal(trace[0].at,6);
 assert.equal(trace[19].text,'Look at that 25');
 assert.deepEqual(readBeats(JSON.parse(JSON.stringify(trace))),trace);
});
test('only a completed older-cub resolution creates a matching durable callback',()=>{
 assert.equal(denCallback({phase:'departure',outcome:'lost'}),null);
 assert.equal(denCallback({phase:'closed',outcome:'lost'}),'denCameBack');
 assert.equal(denCallback({phase:'closed',outcome:'won'}),'denKept');
 assert.equal(denCallback(null),null);
});
test('authored fight and aftercare lines are distinct and scoped',()=>{
 const lines=Object.values(DEFENSE_WORDS).flat();
 assert.ok(lines.length>=35);
 assert.equal(new Set(lines).size,lines.length);
});
