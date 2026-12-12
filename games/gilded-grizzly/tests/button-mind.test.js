import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {makeMind,readMind,notice,behavior,chooseGoal} from '../dist/button-mind.js';
import {sceneLine,stageFor,SCENES} from '../dist/button-scenes.js';
import {MOTIONS,STAGE_POSES,stage} from '../dist/cub-stage.js';
import {scores,illustrative,initial} from '../dist/engine.js';
const later=100000;
test('Button keeps bounded memories, and decline, delay, wait and feed have different consequences',()=>{
 let m=notice(makeMind(later),'paid',{gross:25,net:15,honey:1,honeyEarned:true,shape:'Paw Point',bear:'Brown Bear'},later+1);
 assert.equal(m.goal,'honey');assert.equal(m.lastBear,'Brown Bear');
 m=notice(m,'later',{honey:1},later+2);assert.equal(m.goal,'honey');assert.equal(m.lastOffer,'later');
 m=notice(m,'wait',{honey:1},later+3);assert.equal(m.waitStep,1);
 const mood=m.mood;
 m=notice(m,'refuse',{honey:1},later+4);assert.equal(m.waiting,false);assert.ok(m.mood<mood);
 let r=readMind(JSON.parse(JSON.stringify(m)),later+5);assert.equal(r.lastOffer,'refuse');assert.equal(r.history.at(-1).kind,'refuse');
 r=notice(r,'feed',{honey:0},later+6);assert.equal(r.lastOffer,'fed');assert.equal(r.lastGift,'honey');assert.equal(r.goal,'watch');
 for(let i=0;i<35;i++)r=notice(r,'visit',{detail:'Sitting together.'},later+7+i);
 assert.equal(r.history.length,24);assert.equal(r.counts.visit,35);
});
test('goals choose different independent actions and needs are actually satisfied',()=>{
 let m=makeMind(later);m.thirst=90;m.goal=chooseGoal(m);
 assert.equal(behavior(m),'water');m=notice(m,'water',{},later+1);assert.equal(m.goal,'watch');
 m.hunger=88;m.goal=chooseGoal(m);assert.equal(behavior(m),'meat');m=notice(m,'meat',{},later+2);assert.equal(Math.round(m.hunger),19);
 m.energy=24;m.goal=chooseGoal(m);assert.equal(behavior(m),'bedding');m=notice(m,'bedding',{},later+3);assert.equal(Math.round(m.energy),73);
 m.attention=20;m.goal=chooseGoal(m);assert.equal(behavior(m),'toy');
});
test('mind has no effect on wallet/odds; observation never mutates old state',()=>{
 const wallet=initial(),before=structuredClone(wallet),mind=makeMind();
 const m=notice(mind,'paid',{gross:8,net:-2,honey:4},3);
 assert.notEqual(m,mind);assert.deepEqual(mind.history,[]);assert.deepEqual(wallet,before);
});
test('scene library has 125+ authored v5 lines and every frame has raster art',()=>{
 assert.ok(Object.values(SCENES).flat().length>125);
 assert.notEqual(sceneLine('lowBalance',makeMind()),sceneLine('backFed',makeMind()));
 const all=[...new Set([...Object.values(stageFor),...STAGE_POSES,...Object.values(MOTIONS).flat().map(f=>f.pose).filter(Boolean)])];
 for(const p of all)assert.ok(statSync(new URL('../dist/assets/button-'+p+'.webp',import.meta.url)).size>2000,p);
});
test('animated bedding has three gait poses, absence, carry and settle; reduced motion arrives safely',()=>{
 const f=MOTIONS.bedding.map(x=>x.pose);
 assert.equal(new Set(f.slice(0,8)).size,3);assert.ok(f.indexOf(null)<f.indexOf('carry'));assert.equal(f.at(-1),'bed');
 const image={style:{},dataset:{}},host={dataset:{}},cloud={hidden:true};let ended=false;
 const st=stage({image,stage:host,cloud,bear:n=>n,reduced:true});
 st.play('bedding',()=>{ended=true;});assert.equal(image.dataset.pose,'bed');assert.equal(ended,true);
});
test('training boards score the teaching answers with the existing engine',()=>{
 for(const [id,answer] of [['vertical','Tree Climb'],['arrow','Paw Point'],['full','GRIZZLY GRAND']])assert.equal(scores(illustrative[id],10).pattern.name,answer);
});
