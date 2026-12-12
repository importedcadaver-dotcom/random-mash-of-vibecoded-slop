import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDen,invite,nudge,finishDrink,finishRoll,nestBlanket,advanceDryCorner,lineThree,placeItems,sitPlace,visitorDue,creekActive,shouldOfferCreek,introduceCreek,creekChoice,advanceCreek,advanceCreekCooldown,FEATURED_VISIT_DELAY,FEATURED_VISIT_COOLDOWN} from '../dist/den.js';
import {DEN_LIFE} from '../dist/button-den-life.js';
const save=d=>JSON.parse(JSON.stringify(d));
test('Old V9 owners keep their props; laid bedding can look wrong, be folded, get damp, and be dried',()=>{
 let d=readDen({cone:'mat',blanket:'shelf',stone:'mat',visits:2});
 assert.equal(d.cubVisits,1); assert.equal(d.stone,'mat');assert.equal(d.fold,'good');
 d=nudge(d,'blanket');assert.equal(d.blanket,'nest');assert.equal(d.fold,'wrong');
 d=nudge(d,'blanket');assert.equal(d.blanket,'nest');assert.equal(d.fold,'good');
 for(let i=0;i<3;i++)d=finishDrink(d);
 assert.equal(d.bottle,'tipped');assert.equal(d.fold,'damp');
 assert.equal(finishDrink(d),d);
 d=nudge(d,'water');assert.equal(d.bottle,'mat');
 d=nudge(d,'blanket');assert.equal(d.blanket,'drying');assert.equal(d.fold,'damp');
 assert.equal(readDen(save(d)).blanket,'drying');
 assert.equal(nestBlanket(d),d);
 for(let i=0;i<12;i++)d=advanceDryCorner(d,1000);
 d=nestBlanket(d);assert.equal(d.blanket,'nest');
});
test('Prop movement, sitting and one real set of objects survive reload',()=>{
 let d=readDen();d=nudge(d,'cone');d=finishRoll(d);assert.equal(d.cone,'rolled');
 d=invite(d,25);assert.equal(d.stone,'mat');
 d=nudge(d,'stone');d=sitPlace(sitPlace(d,'by'),'close');assert.equal(d.stone,'nest');assert.equal(d.sits,1);
 d=readDen(save(d),100);assert.equal(d.seat,'close');assert.equal(placeItems(d,'stone'),'nest');
 d=lineThree(d);assert.equal(d.layout,3);assert.equal(placeItems(d,'water'),'mat');assert.equal(d.cone,'mat');
 assert.equal(sitPlace(d,null).seat,null);
});
test('Featured creek encounters are rare, gated to the returning creek cub, and obey disabled visits',()=>{
 let d=readDen();assert.equal(visitorDue({...d,quietVisits:false},0,100000),false);
 d=invite(d,1);
 assert.equal(shouldOfferCreek(d,{elapsed:FEATURED_VISIT_DELAY,featured:false}),false);
 d=invite(d,60000);assert.equal(d.guest,'adult');
 assert.equal(shouldOfferCreek(d,{elapsed:FEATURED_VISIT_DELAY,featured:false}),false);
 d=invite(d,120000);
 assert.equal(shouldOfferCreek(d,{elapsed:FEATURED_VISIT_DELAY-1,featured:false}),false);
 assert.equal(shouldOfferCreek(d,{elapsed:FEATURED_VISIT_DELAY,featured:true}),false);
 assert.equal(shouldOfferCreek(d,{elapsed:FEATURED_VISIT_DELAY,featured:false}),true);
});
test('Creek disagreement has three peaceful outcomes and a small scuffle with three resolutions',()=>{
 let d=invite(readDen(),1);let q=introduceCreek(d);assert.equal(creekActive(q),true);
 for(const [choice,memory] of [['show','show'],['wait','wait'],['touch','share']]){
  const r=creekChoice(q,choice,10);assert.equal(r.creekMemory,memory);assert.equal(r.stone,'mat');assert.equal(creekActive(r),false);
 }
 d=nudge(d,'stone');q=introduceCreek(d);
 const tug=creekChoice(q,'touch',20);assert.equal(tug.creek.phase,'tug');
 const held=readDen(save(tug),10000000);assert.equal(held.creek.phase,'tug');assert.equal(held.guest,'cub');
 for(const [choice,place] of [['separate','nest'],['move','shelf'],['back','mat']]){
  const r=creekChoice(held,choice,1000);
  assert.equal(r.stone,place);assert.equal(r.creekMemory,choice);assert.equal(creekActive(r),false);
  assert.equal(creekChoice(r,choice,1100),r);
 }
});
test('More than 34 distinct placed-object and visitor lines, with genuine hints',()=>{
 const lines=Object.values(DEN_LIFE).flat();assert.equal(new Set(lines).size,lines.length);
 assert.ok(Object.entries(DEN_LIFE).filter(([key])=>/^(fold|damp|dry|up|water|milk|meat|vape|seat|stone)/.test(key)).flatMap(([,l])=>l).length>=34);
});
test('A returning visit can reveal the original stone or leave it genuinely behind the bedding',()=>{
 let d=invite(readDen(),1);
 d=creekChoice(introduceCreek(d),'hide',2);
 assert.equal(d.creek.phase,'hidden');assert.equal(d.stone,'behindBedding');assert.equal(d.blanket,'nest');
 assert.equal(lineThree(d),d);assert.equal(nudge(d,'stone'),d);assert.equal(nudge(d,'blanket').stone,'behindBedding');
 d=readDen(save(d),9999999);assert.equal(d.stone,'behindBedding');assert.ok(creekActive(d));
 const admits=creekChoice(d,'admit',10);assert.equal(admits.stone,'mat');assert.equal(admits.creekMemory,'admit');assert.equal(admits.stoneTurn,true);
 assert.equal(creekChoice(admits,'admit',11),admits);
 const keeps=creekChoice(d,'leaveHidden',10);assert.equal(keeps.stone,'behindBedding');assert.equal(keeps.creekMemory,'leaveHidden');
 const older=invite(readDen(save(keeps),80011),80012);assert.equal(older.guest,'adult');assert.equal(older.stone,'behindBedding');
 const returned=invite(readDen(save(older),140000),140001);
 assert.equal(returned.guest,'cub');assert.equal(returned.stone,'behindBedding');
 assert.equal(introduceCreek(returned).creek.phase,'hidden');assert.equal(returned.creekMemory,'leaveHidden');
 assert.equal(nudge(keeps,'blanket').stone,'nest');
});
test('Each creek deadline uses visible granted time, survives reload, and resolves once at its natural boundary',()=>{
 const ask=introduceCreek(invite(readDen(),1));
 const tug=creekChoice(introduceCreek(nudge(invite(readDen(),1),'stone')),'touch',2);
 const hidden=creekChoice(ask,'hide',2);
 for(const [d,wait,expected] of [[ask,30000,'wait'],[tug,9500,'back'],[hidden,22000,'leaveHidden']]){
  let before=advanceCreek(d,wait-1,12345);assert.equal(before.creek.remaining,1);
  before=readDen(save(before),9999999);assert.equal(before.creek.remaining,1);assert.equal(before.guest,'cub');
  assert.equal(advanceCreek(before,0,999999999),before);
  const after=advanceCreek(before,1,999999999);assert.equal(after.creekMemory,expected);assert.equal(creekActive(after),false);
  assert.equal(advanceCreek(after,99999,999999999),after);
 }
});
test('The 20-minute active cooldown persists across session reload and prevents a new featured visitor',()=>{
 const first=introduceCreek(invite(readDen(),1));
 assert.equal(first.featureCooldown,FEATURED_VISIT_COOLDOWN);
 const close=creekChoice(first,'show',50);
 const passed=advanceCreekCooldown(close,FEATURED_VISIT_COOLDOWN-1);
 assert.equal(passed.featureCooldown,1);
 const pause=readDen(save(passed),1000000000);assert.equal(pause.featureCooldown,1);
 const adult=invite(pause,1000000001);
 const returned=invite(adult,1000060001);
 assert.equal(returned.guest,'cub');
 const context={elapsed:FEATURED_VISIT_DELAY,featured:false};
 assert.equal(shouldOfferCreek(returned,context),false);
 const done=advanceCreekCooldown(returned,1);
 assert.equal(shouldOfferCreek(done,context),true);
 assert.equal(shouldOfferCreek(done,{...context,featured:true}),false);
});
