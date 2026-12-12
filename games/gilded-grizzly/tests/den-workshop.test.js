import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {ITEMS,readDen,nudge,invite,lineThree,visitorDue} from '../dist/den.js';
import {DEN_WORDS} from '../dist/button-den-lines.js';
import {readWorkshop,install,priceFor,chargeBoard,charged,collectPressure,applyPart,cloverDrops} from '../dist/workshop.js';
import {paidSpin,scores,initial,illustrative,WILD} from '../dist/engine.js';
import {applyHoney,afterPaid} from '../dist/honey-boost.js';
test('Den objects move between real locations, a visitor brings a stone, and the row survives reload',()=>{
 let d=readDen();assert.equal(d.cone,'shelf');assert.equal(nudge(d,'cone').cone,'mat');
 assert.equal(lineThree(d),d);d=invite(d,401);assert.equal(d.guest,'cub');assert.equal(d.stone,'mat');
 d=lineThree(d);assert.equal(d.layout,3);assert.equal(d.cone,'mat');
 const save=JSON.parse(JSON.stringify(d)),restored=readDen(save,53000);
 assert.equal(restored.guest,null);assert.equal(restored.layout,3);assert.equal(restored.stone,'mat');
 d=invite(restored,55000);assert.equal(d.guest,'adult');assert.equal(d.stone,'mat');
 assert.equal(visitorDue(readDen(),1,94000),true);
});
test('Shelf art is real raster and the dossier-driven lines include more than fifty vape lines',()=>{
 for(const it of Object.values(ITEMS))assert.ok(statSync(new URL('../dist/assets/den/'+it.art+'.webp',import.meta.url)).size>900);
 for(const id of ['guest-adult','guest-cub','hollow'])assert.ok(statSync(new URL('../dist/assets/den/'+id+'.webp',import.meta.url)).size>6000);
 assert.ok(new Set([...(DEN_WORDS.vape),...(DEN_WORDS.vapeAfter),...(DEN_WORDS.shelfVape)]).size>=54);
 assert.ok(Object.values(DEN_WORDS).flat().length>180);
});
test('Back cabinet parts cost play credits, fit only one part and preserve old upgrades',()=>{
 let m=readWorkshop();assert.equal(install(m,'wild',499),null);
 const v=install(m,'wild',1000);assert.equal(v.balance,500);assert.equal(v.workshop.equipped,'wild');
 assert.equal(priceFor(v.workshop,'wild'),2000);
 const next=install(v.workshop,'clover',v.balance);assert.equal(next.balance,250);assert.equal(next.workshop.equipped,'clover');assert.equal(next.workshop.levels.wild,1);
 assert.equal(cloverDrops(scores(illustrative.clover,10),next.workshop),2);
 assert.equal(cloverDrops(scores(illustrative.loss,10),next.workshop),0);
});
test('More pressure is earned by paid Pawprints; one charge leaves the balance of pressure and inserts Wild',()=>{
 const m=readWorkshop();
 assert.equal(chargeBoard(m,()=>.1),null);
 const ready=collectPressure(m,25);assert.equal(charged(ready),true);
 const c=chargeBoard(ready,()=>.41);
 assert.equal(c.board.length,15);assert.ok(c.board.includes(WILD));assert.equal(c.workshop.pressure,13);
 assert.equal(ready.pressure,25);
});
test('Installed part effects stack with Honey Run without changing jackpot or the paying shape',()=>{
 const raw=paidSpin(initial(),Math.random,illustrative.wild,-1);
 const m=install(readWorkshop(),'wild',500).workshop;
 const tuned=applyPart(raw,m);assert.equal(tuned.partExtra,8.75);
 assert.deepEqual(tuned.pattern,raw.pattern);assert.equal(tuned.meter,raw.meter);
 const final=applyHoney(tuned,4);assert.equal(final.gross,87.5);
 assert.equal(afterPaid(final,4,5).paidStreak,6);
 const res=install(m,'super',1000).workshop;assert.equal(applyPart(raw,res).partExtra,17.5);
 assert.equal(applyPart(paidSpin(initial(),Math.random,illustrative.loss,0),res).partExtra,0);
});
