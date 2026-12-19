import {add,compare,mul,ratio,roundMoney} from './wide-number.js';
export const SYMBOLS=[
 ['br','Brown Bear',2.5,'adult'],['po','Polar Bear',2,'adult'],['bl','Black Bear',1.75,'adult'],['pa','Giant Panda',1.5,'adult'],
 ['brc','Brown Bear Cub',1,'cub'],['poc','Polar Bear Cub',.8,'cub'],['blc','Black Bear Cub',.7,'cub'],['pac','Panda Cub',.6,'cub'],
 ['comb','Honeycomb',.4,'low'],['cone','Pine Cone',.3,'low'],['fish','Fish',.25,'low'],['berry','Berry',.2,'low'],
 ['paw','Pawprint',0,'special'],['pot','Honey Pot',0,'scatter'],
 ['wild','Wild Paw',0,'wild'],['clover','Four-Leaf Clover',0,'clover'],['supercomb','Super Honeycomb',3.5,'super'],['supersalmon','Super Salmon',3,'super']
].map(([id,name,value,type])=>({id,name,value,type}));
export const POT=13, PAW=12, WILD=14, CLOVER=15, SUPERCOMB=16, SUPERSALMON=17, STAKES=[5,10,25,50,100], START=1000, TOP=10000, RATE=.005;
export const WEIGHTS=[.033,.041,.049,.052,.035,.042,.049,.054,.205,.151,.105,.079,.025,.025,.014,.025,.009,.007];
export const FREE_WEIGHTS=WEIGHTS.map((w,i)=>i===POT?0:i===PAW?.038:w*(1-.038)/(1-WEIGHTS[POT]-WEIGHTS[PAW]));
export const TIERS=[
 {name:'Mini Cub',seed:50,odds:101},
 {name:'Minor Bear',seed:200,odds:1200},
 {name:'Major Grizzly',seed:1000,odds:12000},
 {name:'Grand Honey',seed:5000,odds:100000}
];
export const SHAPES=[
 ['horizontal','Cub Line',1,3],['vertical','Tree Climb',1,3],['diagonal','River Run',1,3],
 ['four','Honey Trail',2,4],['five','Mama Line',3,5],['arrow','Paw Point',4,5],
 ['triangle','Den Triangle',7,8],['circle','Honey Ring',8,10],['full','GRIZZLY GRAND',10,15]
].map(([id,name,mult,count])=>({id,name,mult,count}));
const byId=Object.fromEntries(SHAPES.map((s,i)=>[s.id,{...s,rank:i}]));
const lines=(r,c,dr,dc,n)=>Array.from({length:n},(_,i)=>(r+i*dr)*5+c+i*dc);
const defs=[];
const def=(id,cells,trace=[cells])=>defs.push({...byId[id],cells,trace});
for(let r=0;r<3;r++){
 for(let c=0;c<3;c++)def('horizontal',lines(r,c,0,1,3));
 for(let c=0;c<2;c++)def('four',lines(r,c,0,1,4));
 def('five',lines(r,0,0,1,5));
}
for(let c=0;c<5;c++)def('vertical',lines(0,c,1,0,3));
for(let c=0;c<3;c++){
 def('diagonal',lines(0,c,1,1,3));
 def('diagonal',lines(2,c,-1,1,3));
}
const flip=seq=>seq.map(i=>(2-Math.floor(i/5))*5+i%5);
const arrow=[10,6,2,8,14], triangle=[...arrow,11,12,13];
def('arrow',arrow);def('arrow',flip(arrow));
def('triangle',triangle,[[...arrow,13,12,11,10]]);
def('triangle',flip(triangle),[flip([...arrow,13,12,11,10])]);
const ring=[1,2,3,9,14,13,12,11,10,5];
// Ten-cell perimeter: three across the top, both sides, and all five across the bottom.
def('circle',ring,[[...ring,1]]);def('circle',flip(ring),[[...flip(ring),flip(ring)[0]]]);
const boardIndices=Array.from({length:15},(_,i)=>i);
def('full',boardIndices,[[0,1,2,3,4,9,14,13,12,11,10,5,0],[5,6,7,8,9]]);
export const PATTERNS=defs.sort((a,b)=>b.mult-a.mult||a.rank-b.rank);
export const round=roundMoney;
const fundRound=n=>typeof n==='number'?Math.round(n*1e6)/1e6:n;
const total=w=>w.reduce((a,b)=>a+b,0);
function cumulative(w){const t=total(w);let a=0;return w.map(p=>a+=p/t);}
const weights=cumulative(WEIGHTS),freeWeights=cumulative(FREE_WEIGHTS);
export function drawBoard(rng=Math.random,free=false){
 const w=free?freeWeights:weights;
 return Array.from({length:15},()=>{let x=rng(),i=0;while(i<w.length-1&&x>=w[i])i++;return i;});
}
export function bestPattern(board,stake){
 let found=null;
 for(const p of PATTERNS){
   if(found&&p.mult<found.mult)break;
   let symbol=board[p.cells[0]],wild=0;
   if(p.id==='full'){
    if(symbol===WILD||symbol===CLOVER||!p.cells.every(i=>board[i]===symbol))continue;
   }else{
    symbol=-1;let valid=true;
    for(const i of p.cells){
     const x=board[i];
     if(x===WILD){wild++;continue;}
     if(symbol===-1)symbol=x;
     else if(x!==symbol){valid=false;break;}
    }
    if(!valid||!SYMBOLS[symbol]?.value)continue;
   }
   const pay=round(mul(stake,(SYMBOLS[symbol]?.value??0)*p.mult));
   if(!found||compare(pay,found.pay)>0)found={...p,symbol,pay,wild};
 }
 return found;
}
export function jackpotAmount(i,stake,pools){
 return round(add(mul(stake,TIERS[i].seed),pools[i]));
}
export function scores(board,stake){
 const pattern=bestPattern(board,stake);
 let scatter=0,paws=0,clovers=0;for(const x of board){scatter+=x===POT;paws+=x===PAW;clovers+=x===CLOVER;}
 return {pattern,pay:pattern?.pay??0,grand:pattern?.id==='full'?round(mul(TOP,stake)):0,scatter,paws,clovers,cloverHoney:clovers>=3?1:0};
}
export function paidSpin(state,rng=Math.random,forcedBoard=null,forcedTier=undefined){
 const {stake}=state;
 const board=forcedBoard??drawBoard(rng);
 const result=scores(board,stake);
 const pools=state.pools.map(p=>fundRound(add(p,ratio(stake,1,800))));
 let tier=-1;
 if(forcedTier!==undefined){tier=forcedTier;}
 else {
  const pick=rng();let threshold=0;
  for(let i=TIERS.length-1;i>=0;i--){threshold+=1/TIERS[i].odds;if(pick<threshold){tier=i;break;}}
 }
 const meter=tier>=0?jackpotAmount(tier,stake,pools):0;
 if(tier>=0)pools[tier]=0;
 return {...result,board,tier,meter,pools,stake,gross:round(add(add(result.pay,result.grand),meter)),bonus:result.scatter>=3};
}
export function freeSpin(bonus,rng=Math.random,forcedBoard=null){
 const board=forcedBoard??drawBoard(rng,true), r=scores(board,bonus.stake);
 const paws=bonus.paws+r.paws, extensions=Math.floor(paws/7);
 return {...r,board,extensions,bonus:{...bonus,left:bonus.left-1+extensions*10,paws:paws%7,total:round(add(add(bonus.total,r.pay),r.grand)),ran:bonus.ran+1}};
}
export function makeBonus(stake){return {stake,paws:0,left:10,ran:0,total:0,paused:false};}
export function initial(){return {v:1,balance:START,stake:10,pools:[0,0,0,0],honey:0,belly:0,fed:0,board:null,bonus:null,settled:null,stage:'ready',last:null,history:[]};}
export function isBig(result){return result.grand>0||result.meter>0||compare(result.gross,mul(10,result.stake))>=0;}
export const illustrative={
 loss:[0,1,2,3,4,5,6,7,8,9,10,11,4,1,3],
 vertical:[6,1,2,3,4,6,5,7,8,9,6,11,4,1,3],
 arrow:[1,2,0,3,4,5,0,7,0,9,0,11,4,1,0],
 bonus:[13,1,2,3,4,5,6,13,8,9,10,11,4,1,13],
 full:Array(15).fill(0),
 wild:[16,1,2,3,4,14,5,7,8,9,16,11,4,1,3],
 clover:[15,1,2,3,4,5,6,15,8,9,10,11,4,1,15],
 extension:[12,12,12,1,2,12,12,12,3,4,12,5,6,7,8]
};
