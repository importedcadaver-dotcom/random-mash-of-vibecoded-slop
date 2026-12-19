import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SYMBOLS,WEIGHTS,FREE_WEIGHTS,TIERS,PATTERNS,STAKES,POT,PAW,WILD,CLOVER,SUPERCOMB,SUPERSALMON,TOP,RATE,initial,bestPattern,scores,paidSpin,freeSpin,makeBonus,illustrative,isBig,jackpotAmount,drawBoard} from '../dist/engine.js';
test('Four species, four cub variants, ten other symbols, and normalized IID weights',()=>{
 assert.equal(SYMBOLS.length,18);assert.equal(SYMBOLS.filter(s=>s.type==='adult').length,4);assert.equal(SYMBOLS.filter(s=>s.type==='cub').length,4);
 for(const weights of [WEIGHTS,FREE_WEIGHTS])assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-9);
 assert.equal(FREE_WEIGHTS[POT],0);assert.ok(FREE_WEIGHTS[PAW]>WEIGHTS[PAW]);
});
test('Every defined shape is bounded, uses unique cells, and has the approved multiplier',()=>{
 const mult={horizontal:1,vertical:1,diagonal:1,four:2,five:3,arrow:4,triangle:7,circle:8,full:10};
 for(const {id,cells,count,trace,mult:m} of PATTERNS){
  assert.equal(m,mult[id]);assert.equal(cells.length,count);assert.equal(cells.length,new Set(cells).size);
  assert.ok(cells.every(i=>i>=0&&i<15));assert.ok(trace.flat().every(i=>cells.includes(i)));
 }
});
test('Distinct scoring shapes absorb lower matches with no double pay',()=>{
 for(const name of ['horizontal','vertical','diagonal','four','five','arrow','triangle','circle','full']){
   const p=PATTERNS.find(x=>x.id===name), b=Array(15).fill(PAW);
   for(const i of p.cells)b[i]=0;
   assert.equal(bestPattern(b,10)?.id,name);
   assert.equal(scores(b,10).pay,2.5*p.mult*10);
 }
});
test('Two equal-rank patterns pay only the more valuable one',()=>{
 const b=illustrative.loss.slice();[0,5,10].forEach(i=>b[i]=1);[4,9,14].forEach(i=>b[i]=0);
 assert.equal(scores(b,10).pattern.id,'vertical');
 assert.equal(scores(b,10).pay,25);
});
test('Plain loss and brief examples settle exactly',()=>{
 let s=paidSpin(initial(),Math.random,illustrative.loss,-1);
 assert.equal(s.gross,0);assert.equal(s.bonus,false);
 s=paidSpin(initial(),Math.random,illustrative.vertical,-1);
 assert.equal(s.pattern.id,'vertical');assert.equal(s.gross,7);assert.equal(s.gross-s.stake,-3);assert.equal(isBig(s),false);
 s=paidSpin(initial(),Math.random,illustrative.arrow,-1);
 assert.equal(s.gross,100);assert.equal(isBig(s),true);
});
test('Three separate pots trigger one bonus; two do not',()=>{
 assert.equal(paidSpin(initial(),Math.random,illustrative.bonus,-1).bonus,true);
 const two=illustrative.bonus.slice();two[14]=PAW;
 assert.equal(paidSpin(initial(),Math.random,two,-1).bonus,false);
});
test('Free Spins begin at ten, every seventh paw extends ten, and a remainder carries over',()=>{
 let b=makeBonus(10);
 const r=freeSpin(b,Math.random,illustrative.extension);
 assert.equal(b.left,10);assert.equal(r.extensions,1);assert.equal(r.bonus.left,19);assert.equal(r.bonus.ran,1);assert.equal(r.bonus.paws,0);
 b={...r.bonus,paws:6};
 const v=freeSpin(b,Math.random,Array(15).fill(PAW));
 assert.equal(v.extensions,3);assert.equal(v.bonus.left,48);assert.equal(v.bonus.paws,0);
});
test('Four pots are funded equally, and only the won meter resets',()=>{
 const s=initial(),a=paidSpin(s,Math.random,illustrative.loss,-1);
 assert.equal(TIERS.length,4);assert.deepEqual(a.pools,Array(4).fill(s.stake*RATE/4));
 const b=paidSpin({...s,pools:[2,7,13,17]},Math.random,illustrative.loss,1);
 assert.equal(jackpotAmount(1,s.stake,[2,7,13,17]),2007);
 assert.equal(b.meter,2007.01);assert.deepEqual(b.pools,[2.0125,0,13.0125,17.0125]);assert.equal(b.gross,b.meter);
});
test('One board-fill awards its shape plus the separate Grizzly Grand, even on special symbols',()=>{
 const s=paidSpin(initial(),Math.random,illustrative.full,-1);
 assert.equal(s.pay,250);assert.equal(s.grand,TOP*10);assert.equal(s.gross,100250);
 assert.equal(scores(Array(15).fill(PAW),10).grand,TOP*10);
});
test('Changing stake keeps the draw unchanged and scales the same match',()=>{
 for(const stake of STAKES){let seed=3;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
  const a=paidSpin({...initial(),stake},rng);seed=3;const r=paidSpin(initial(),rng);
  assert.deepEqual(a.board,r.board);assert.equal(a.tier,r.tier);
 }
 assert.ok(drawBoard(()=>.999999,true).every(x=>x===SUPERSALMON));
});

test('Wild Paw fills a paid shape, never a nonpaying symbol or the full-board award',()=>{
 const w=scores(illustrative.wild,10);assert.equal(w.pattern.symbol,SUPERCOMB);assert.equal(w.pattern.wild,1);assert.equal(w.pay,35);
 assert.equal(scores(Array(15).fill(WILD),10).grand,0);assert.equal(scores(Array(15).fill(WILD),10).pay,0);
 const b=Array(15).fill(0);b[0]=WILD;assert.equal(scores(b,10).grand,0);
 const pot=illustrative.bonus.slice();pot[14]=WILD;assert.equal(scores(pot,10).scatter,2);
 assert.equal(scores(Array(15).fill(CLOVER),10).grand,0);
});
test('Three or more Clover tiles make one honey drop, independent of payout',()=>{
 const t=scores(illustrative.clover,10);assert.equal(t.clovers,3);assert.equal(t.cloverHoney,1);assert.equal(t.pay,0);
 const b=illustrative.clover.slice();b[14]=WILD;assert.equal(scores(b,10).cloverHoney,0);
 assert.equal(freeSpin(makeBonus(10),Math.random,illustrative.clover).cloverHoney,1);
});
