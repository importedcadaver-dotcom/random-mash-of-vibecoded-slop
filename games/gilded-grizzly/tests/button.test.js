import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {poseFor} from '../dist/cub-stage.js';
import {MOMENTS,newButton} from '../dist/button.js';
test('Button has over one hundred non-identical lines and all referenced poses exist',()=>{
 const lines=Object.values(MOMENTS).flatMap(v=>v.lines);
 assert.ok(new Set(lines).size>=100);assert.ok(lines.every(line=>line.length<46));
 for(const {pose} of Object.values(MOMENTS))
   assert.ok(statSync(new URL('../dist/assets/button-'+(poseFor[pose]??pose)+'.webp',import.meta.url)).size>2000,pose);
});
test('Button does not repeat the first loss line while cycling losses; paid net classes are distinct',()=>{
 const b=newButton();
 assert.equal(b.paid(0,10),'loss');assert.equal(b.take('loss').text,'NO HONEY!!');
 assert.equal(b.paid(0,10),'loss');assert.equal(b.take('loss').text,'YOU DID THAT!!');assert.equal(b.lossStreak,2);
 assert.equal(b.paid(7,10),'partial');assert.equal(b.lossStreak,0);assert.equal(b.paid(10,10),'even');assert.equal(b.paid(15,10),'win');
});
test('Visiting Button changes dialogue only and does not clear his loss streak',()=>{
 const b=newButton();b.paid(0,10);b.paid(0,10);
 assert.equal(b.take('greet').pose,'wave');assert.equal(b.take('pat').pose,'belly');
 assert.equal(b.take('empty').pose,'sniff');assert.equal(b.take('grumpyPat').pose,'huffy');assert.equal(b.lossStreak,2);
});
