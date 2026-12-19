import {SYMBOLS,drawBoard,bestPattern} from '../dist/engine.js';
import {HOLD_INTERVAL} from '../dist/hold-ticket.js';
const repeats=Number(process.argv[2]??100000);
if(!Number.isSafeInteger(repeats)||repeats<1)throw Error('Supply a positive whole sample size');
let seed=0x184adc77;
function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
function award(b){return bestPattern(b,1)?.pay??0;}
function selectHigh(b){
 return b.reduce((best,s,i)=>SYMBOLS[s].value>SYMBOLS[b[best]].value?i:best,0);
}
const sums={alwaysFirst:{total:0,positive:0},highestVisibleValue:{total:0,positive:0}};
for(let i=0;i<repeats;i++){
 const first=drawBoard(rng),rest=drawBoard(rng);
 for(const [label,held] of [['alwaysFirst',0],['highestVisibleValue',selectHigh(first)]]){
  const result=[...rest];result[held]=first[held];
  const pay=award(result);sums[label].total+=pay;if(pay>0)sums[label].positive++;
 }
}
console.log(JSON.stringify({seed:'0x184adc77',repeats,ticketInterval:HOLD_INTERVAL,strategies:Object.fromEntries(
 Object.entries(sums).map(([key,{total,positive}])=>[key,{meanTicketAward:Number((total/repeats).toFixed(6)),
  positiveRate:Number((positive/repeats).toFixed(6)),constantStakePerPaidRound:Number((total/repeats/HOLD_INTERVAL).toFixed(6))}])
)},null,2));
