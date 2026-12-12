import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,paidSpin,illustrative,WILD} from '../dist/engine.js';
import {PARTS,comparePart,readWorkshop,noteBlueprints,unlocked,quoteBuild,buyQuoted,maxBuild,applyPart} from '../dist/workshop.js';
import {WORKSHOP_RECEIPTS,workshopPracticeSeed,workshopPracticeReceipt} from '../dist/workshop-practice.js';
import {afterPaid,applyHoney} from '../dist/honey-boost.js';

const ids=Object.keys(PARTS);
const fits=(w,id)=>({...w,equipped:id});
const pay=board=>paidSpin(initial(),()=>{throw new Error('fixed board');},board,-1);
const expected={
 // Stock, Clover Press, Wild Valve, Super Reservoir, Double Press, Split Valve, Deep Reservoir.
 zero:[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],
 partial:[[5,1],[5,1],[5,1],[5,1],[5,1],[5,1],[5,1]],
 clover:[[0,1],[0,2],[0,1],[0,1],[0,3],[0,1],[0,1]],
 dual:[[70,1],[70,1],[87.5,1],[105,3],[70,1],[105,3],[122.5,3]],
 jackpot:[[500.01,3],[500.01,3],[500.01,3],[500.01,3],[500.01,3],[500.01,3],[500.01,3]],
 grand:[[100700,3],[100700,3],[100700,3],[101050,3],[100700,3],[100700,3],[101225,3]]
};
test('Disposable fixture gallery: every part and stock is audited against manually calculated values for six board classes',()=>{
 const {workshop:w,balance}=workshopPracticeSeed();
 assert.equal(balance,10000.43);
 assert.equal(w.equipped,'wild');
 assert.ok(ids.every(id=>unlocked(w,id)));
 const snap=JSON.stringify(w);
 for(const id of Object.keys(WORKSHOP_RECEIPTS)){
  const r=workshopPracticeReceipt(id,w),before=JSON.stringify(r);
  const cmp=[null,...ids].map(part=>{const out=comparePart(r,w,part,1);return [out.estimate.gross,out.estimate.honey];});
  assert.deepEqual(cmp,expected[id],id);
  assert.equal(JSON.stringify(r),before);
 }
 assert.equal(JSON.stringify(w),snap);
 assert.equal(workshopPracticeReceipt('unknown',w),null);
 assert.deepEqual(afterPaid(workshopPracticeReceipt('partial',w),4,2),{honeyPips:4,paidStreak:3,broke:false});
 assert.deepEqual(afterPaid(workshopPracticeReceipt('zero',w),4,2),{honeyPips:0,paidStreak:0,broke:true});
});

test('Settlement audits exact positive and negative blueprint criteria on paid-only board data',()=>{
 const w=readWorkshop();
 assert.deepEqual(ids.filter(id=>unlocked(w,id)),['clover','wild','super']);
 const plain=pay(illustrative.loss),twoClovers=pay(illustrative.clover.map((v,i)=>i===14?1:v));
 const superNonMatch=pay(illustrative.loss.map((v,i)=>i===0?16:v));
 for(const board of [plain,twoClovers,superNonMatch])assert.equal(noteBlueprints(w,board),w);
 assert.deepEqual(noteBlueprints(w,pay(illustrative.wild)).plans,{double:0,split:0,deep:1});
 let seen=w;
 for(let i=0;i<4;i++){
  const copy={...pay(illustrative.clover),cheated:true};assert.equal(noteBlueprints(seen,copy),seen);
  seen=noteBlueprints(seen,pay(illustrative.clover));
  assert.equal(unlocked(seen,'double'),i>=2);
 }
 const dual=pay(illustrative.wild.map((v,i)=>i===10?WILD:v));
 seen=noteBlueprints(seen,dual);assert.equal(unlocked(seen,'split'),true);assert.equal(unlocked(seen,'deep'),false);
 seen=noteBlueprints(seen,pay(illustrative.wild));assert.equal(unlocked(seen,'deep'),true);
 for(let i=0;i<6;i++)assert.equal(noteBlueprints(seen,dual),seen);
 assert.deepEqual(seen.notice,['double','split','deep']);
});

test('All six purchase, fail below exact cost, reject stale quote, and swap without stacking',()=>{
 const {workshop:seed}=workshopPracticeSeed();
 for(const id of ids){
  const start=readWorkshop({plans:seed.plans});
  const base=PARTS[id].price;
  assert.equal(quoteBuild(start,id,base-.01,1),null,id);
  const quote=quoteBuild(start,id,base*5+.43,2);
  assert.equal(quote.price,base*5,id);
  assert.equal(maxBuild(start,id,base*5-.01),1,id);
  assert.equal(maxBuild(start,id,base*5+.43),2,id);
  const b=buyQuoted(start,base*5+.43,quote);
  assert.equal(b.balance,.43,id); assert.equal(b.workshop.levels[id],2,id);
  assert.equal(b.workshop.equipped,id,id);
  assert.equal(buyQuoted(b.workshop,1000000,quote),null,id);
 }
 const w=readWorkshop({levels:Object.fromEntries(ids.map(id=>[id,1]))});
 const raw=pay(illustrative.wild.map((v,i)=>i===10?WILD:v));
 const fitted=ids.map(id=>applyHoney(applyPart(raw,fits(w,id)),4).gross);
 assert.deepEqual(fitted,[70,87.5,105,70,105,122.5]);
 assert.deepEqual(readWorkshop(JSON.parse(JSON.stringify(fits(w,'deep')))),fits(w,'deep'));
});
