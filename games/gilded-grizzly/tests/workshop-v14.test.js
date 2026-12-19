import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exact,add,sub} from '../dist/wide-number.js';
import {applyHoney} from '../dist/honey-boost.js';
import {initial,illustrative,paidSpin,WILD} from '../dist/engine.js';
import {PARTS,applyPart,cloverDrops,noteBlueprints,readWorkshop,unlocked,maxBuild,quoteBuild,buyQuoted,priceFor,comparePart} from '../dist/workshop.js';
const from=(board,tier=-1)=>paidSpin(initial(),()=>{throw new Error('must not draw')},board,tier);
const doubleWild=illustrative.wild.map((v,i)=>i===10?WILD:v);

test('Blueprints use real paid-board facts, persist, and cannot progress from forced tests',()=>{
 const clover=from(illustrative.clover), superBoard=from(illustrative.wild), split=from(doubleWild);
 let m=readWorkshop({levels:{clover:2,wild:1},equipped:'wild',pressure:16});
 assert.equal(m.levels.clover,2);
 assert.equal(m.equipped,'wild');
 assert.equal(m.pressure,16);
 assert.equal(quoteBuild(m,'double',9000,1),null);
 assert.equal(noteBlueprints(m,{...split,cheated:true}),m);
 m=noteBlueprints(m,clover);m=noteBlueprints(m,clover);
 assert.equal(unlocked(m,'double'),false);
 m=noteBlueprints(m,clover); assert.deepEqual(m.notice,['double']);
 assert.equal(noteBlueprints(m,clover),m);
 assert.equal(split.pattern.wild,2);
 m=noteBlueprints(m,split); assert.equal(unlocked(m,'split'),true);
 assert.equal(unlocked(m,'deep'),false);
 m=noteBlueprints(m,superBoard); assert.equal(unlocked(m,'deep'),true);
 assert.deepEqual(readWorkshop(JSON.parse(JSON.stringify(m))),m);
});

test('Buying up to an exact amount uses summed squares, with cents, stale quote and migration checks',()=>{
 const m=readWorkshop({levels:{clover:2},equipped:'clover'});
 assert.equal(priceFor(m,'clover',3),12500);
 assert.equal(maxBuild(m,'clover',12499.99),2);
 assert.equal(maxBuild(m,'clover',12500),3);
 const q=quoteBuild(m,'clover',12500.43,3);
 assert.equal(q.to,5);
 assert.equal(buyQuoted(m,12499.99,q),null);
 const b=buyQuoted(m,12500.43,q);
 assert.equal(b.balance,.43);
 assert.equal(b.workshop.levels.clover,5);
 assert.equal(buyQuoted(b.workshop,90000,q),null);
 assert.equal(quoteBuild(m,'wild',90000,1.5),null);
 assert.equal(quoteBuild(m,'wild',90000,0),null);
 assert.equal(maxBuild(m,'deep',1000000),0);
});

test('Huge bulk prices and max affordability remain exact without walking levels',()=>{
 const from=10n**85n,count=10n**81n,price=500n;
 const sum=n=>n*(n+1n)*(2n*n+1n)/6n;
 const m=readWorkshop({levels:{wild:from.toString()},equipped:'wild'});
 const cost=price*(sum(from+count)-sum(from));
 assert.equal(exact(priceFor(m,'wild',count.toString())),cost.toString());
 const wallet=cost.toString();
 assert.equal(exact(maxBuild(m,'wild',wallet)),count.toString());
 assert.equal(exact(maxBuild(m,'wild',sub(wallet,0.01))),(count-1n).toString());
 const b=buyQuoted(m,add(wallet,.39),quoteBuild(m,'wild',wallet,count.toString()));
 assert.equal(exact(b.balance),'0.39');
 assert.equal(exact(b.workshop.levels.wild),(from+count).toString());
});

test('Sidegrades affect only their intended components, cannot stack and stay disabled in practice',()=>{
 const r=from(doubleWild,1);
 const m=readWorkshop({levels:{split:2,deep:3,double:1},equipped:'split'});
 const split=applyPart(r,m);
 assert.equal(split.partExtra,r.pay);
 assert.equal(split.meter,r.meter);
 assert.equal(applyPart(r,m,{sidegrades:false}).partExtra,0);
 const deep=applyPart(r,{...m,equipped:'deep'});
 assert.equal(deep.partExtra,r.pay*2.25);
 assert.equal(deep.meter,r.meter);
 assert.equal(cloverDrops(from(illustrative.clover),{...m,equipped:'double'}),3);
 assert.equal(cloverDrops(from(illustrative.clover),{...m,equipped:'double'},{sidegrades:false}),1);
 const grand=from(illustrative.full);
 assert.equal(applyPart(grand,{...m,equipped:'deep'}).gross,grand.gross);
 // A Split Valve is unchanged per level on a one-Wild win; premium price buys double-Wild upside.
 const single=from(illustrative.wild);
 const original=readWorkshop({levels:{wild:2},equipped:'wild'});
 assert.equal(applyPart(single,m).partExtra,applyPart(single,original).partExtra);
 assert.ok(PARTS.split.price>PARTS.wild.price);
});

test('Last-board quote is pure, honors the historical boost and keeps independent awards unchanged',()=>{
 const raw=from(doubleWild,0);
 const m=readWorkshop({levels:{split:1,super:1},equipped:'super'});
 const receipt=applyHoney(applyPart(raw,m),5), copy=JSON.stringify([m,receipt]);
 const quoted=comparePart(receipt,m,'split',2);
 const stock=comparePart(receipt,m,null,0);
 const expected=applyHoney(applyPart(raw,{...m,equipped:'split',levels:{...m.levels,split:2}}),5);
 assert.equal(quoted.previous.gross,receipt.gross);
 assert.equal(quoted.estimate.gross,expected.gross);
 assert.equal(quoted.estimate.honey,3);
 assert.equal(stock.estimate.gross,applyHoney(raw,5).gross);
 assert.equal(JSON.stringify([m,receipt]),copy);
 assert.deepEqual(comparePart(null,m,'split',1),null);
});

test('The same seeded draw is identical with every loadout, including pressure/jackpot fields',()=>{
 const feed=()=>{
  let k=1111;
  return ()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/2**32;};
 };
 const m=readWorkshop({levels:Object.fromEntries(Object.keys(PARTS).map(id=>[id,3]))});
 const rng1=feed(), rng2=feed();
 for(let i=0;i<250;i++){
  const raw=paidSpin(initial(),rng1), original=paidSpin(initial(),rng2);
  for(const equipped of Object.keys(PARTS)){
   const mod=applyPart(raw,{...m,equipped});
   for(const key of ['board','pattern','pools','paws','clovers','meter','grand','bonus'])assert.deepEqual(mod[key],original[key]);
  }
 }
});
