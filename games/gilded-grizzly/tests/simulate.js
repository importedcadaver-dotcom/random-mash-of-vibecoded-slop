import {WEIGHTS,FREE_WEIGHTS,TIERS,RATE,TOP,POT,WILD,CLOVER,drawBoard,scores,makeBonus,freeSpin} from '../dist/engine.js';
let seed=651721; const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
const N=Number(process.argv[2])||1000000,K=20000,stake=100;
let payouts=0,hits=0,trigger=0; const shape={};
for(let i=0;i<N;i++){
 const a=scores(drawBoard(rng),stake);payouts+=a.pay/stake;
 if(a.pattern){hits++;shape[a.pattern.id]=(shape[a.pattern.id]||0)+1;}
 if(a.scatter>=3)trigger++;
}
let total=0,length=0,max=0;
for(let i=0;i<K;i++){
 let b=makeBonus(stake);
 while(b.left>0)b=freeSpin(b,rng).bonus;
 length+=b.ran;total+=b.total/stake;max=Math.max(max,b.ran);
}
const p=WEIGHTS[POT],q=1-p, exactTrigger=1-q**15-15*p*q**14-105*p*p*q**13;
const exactGrand=WEIGHTS.reduce((a,b,i)=>a+((i===WILD||i===CLOVER)?0:b**15),0);
const seedEV=TIERS.reduce((a,t)=>a+t.seed/t.odds,0);
const bonusEV=exactTrigger*total/K;
console.log(JSON.stringify({N,K,baseHit:hits/N,basePatternReturn:payouts/N,bonusObserved:trigger/N,exactTrigger,exactGrand,meanBonusSpins:length/K,maxBonusSpins:max,freeSpinEV:bonusEV,jackpotSeeds:seedEV,poolReturnLongRun:RATE,estimate:payouts/N+bonusEV+seedEV+RATE+exactGrand*TOP,shape,normalization:FREE_WEIGHTS.reduce((a,b)=>a+b,0)},null,2));
