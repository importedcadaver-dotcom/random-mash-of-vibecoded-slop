import {add,sub,mul,ratio,roundMoney,compare,positive,valid,whole,isWhole,exact,normalize} from './wide-number.js';
import {CLOVER,POT,PAW,SUPERCOMB,SUPERSALMON,WILD,drawBoard,scores} from './engine.js';
import {applyHoney} from './honey-boost.js';
export const PRESSURE=12;
export const PARTS=Object.freeze({
 clover:{art:'clover',name:'Clover Press',price:250,detail:'A Clover board gives one additional honey drop per level.'},
 wild:{art:'wild',name:'Wild Valve',price:500,detail:'Add +0.25× per level to a paying shape completed by Wild Paw.'},
 super:{art:'supercomb',name:'Super Reservoir',price:800,detail:'Add +0.5× per level to a matching Super Honeycomb or Super Salmon.'},
 double:{art:'clover',name:'Double Press',price:750,needs:3,requirement:'Land three paid boards with at least three actual Clovers.',detail:'A Clover board gives two additional drops of honey per level.'},
 split:{art:'wild',name:'Split Valve',price:1500,needs:1,requirement:'Win a paid shape with at least two substituting Wild Paws.',detail:'Add +0.25× per level for each Wild Paw substituting in a paying shape.'},
 deep:{art:'supercomb',name:'Deep Reservoir',price:2400,needs:2,requirement:'Win paid shapes with matching Super Honeycomb or Super Salmon on two boards.',detail:'Add +0.75× per level to a matching Super Honeycomb or Super Salmon.'}
});
const integer=v=>valid(v)&&positive(v)?whole(v):0;
export function readWorkshop(value){
 const lv=Object.fromEntries(Object.keys(PARTS).map(id=>[id,integer(value?.levels?.[id])]));
 const equipped=Object.hasOwn(PARTS,value?.equipped)&&positive(lv[value.equipped])?value.equipped:null;
 const plans=Object.fromEntries(Object.entries(PARTS).filter(([,p])=>p.needs).map(([id,p])=>[id,Math.min(p.needs,Number(integer(value?.plans?.[id])))]));
 for(const id of Object.keys(plans))if(positive(lv[id]))plans[id]=PARTS[id].needs;
 const notice=Object.keys(plans).filter(id=>value?.notice?.includes?.(id)&&plans[id]===PARTS[id].needs);
 return {levels:lv,equipped,pressure:integer(value?.pressure),plans,notice};
}
export const unlocked=(m,id)=>Object.hasOwn(PARTS,id)&&(!PARTS[id].needs||m.plans?.[id]>=PARTS[id].needs||positive(m.levels?.[id]));
export function noteBlueprints(m,result){
 if(result?.cheated||!result?.board)return m;
 const plans={...m.plans},notice=[...(m.notice??[])];let changed=false;
 const qualifying={double:result.clovers>=3,split:positive(result.pay)&&result.pattern?.wild>=2,deep:positive(result.pay)&&[SUPERCOMB,SUPERSALMON].includes(result.pattern?.symbol)};
 for(const [id,ok] of Object.entries(qualifying)){
  if(!ok||unlocked(m,id))continue;
  plans[id]=(plans[id]??0)+1;changed=true;
  if(plans[id]===PARTS[id].needs)notice.push(id);
 }
 return changed?{...m,plans,notice}:m;
}
const asInt=v=>BigInt(exact(whole(v)));
const sumSquares=n=>n*(n+1n)*(2n*n+1n)/6n;
function costInt(base,from,count){return base*(sumSquares(from+count)-sumSquares(from));}
export function priceFor(m,id,count=1){
 if(!Object.hasOwn(PARTS,id)||!valid(count)||!isWhole(count)||!positive(count))return null;
 return normalize(costInt(BigInt(PARTS[id].price),asInt(m.levels[id]??0),asInt(count)));
}
export function maxBuild(m,id,balance){
 if(!unlocked(m,id)||!valid(balance)||!positive(balance))return 0;
 const budget=asInt(balance),base=BigInt(PARTS[id].price),from=asInt(m.levels[id]??0);
 if(costInt(base,from,1n)>budget)return 0;
 // Limit the search by both the next level's cost and the lower bound sum(k²)>=count³/3.
 const byLevel=budget/costInt(base,from,1n)+1n;
 const byVolume=10n**BigInt(Math.ceil((3n*budget).toString().length/3));
 let lo=1n,hi=byLevel<byVolume?byLevel:byVolume;
 while(hi-lo>1n){
  const mid=(hi+lo)/2n;
  if(costInt(base,from,mid)<=budget)lo=mid;else hi=mid;
 }
 return normalize(lo);
}
export function quoteBuild(m,id,balance,count){
 if(!unlocked(m,id))return null;
 const price=priceFor(m,id,count),from=m.levels[id]??0;
 if(price===null||compare(balance,price)<0)return null;
 return {id,count:normalize(count),from,price,to:add(from,count)};
}
export function buyQuoted(m,balance,quote){
 if(!quote)return null;
 const fresh=quoteBuild(m,quote.id,balance,quote.count);
 if(!fresh||compare(fresh.from,quote.from)!==0||compare(fresh.price,quote.price)!==0)return null;
 return {balance:roundMoney(sub(balance,fresh.price)),workshop:{...m,equipped:fresh.id,levels:{...m.levels,[fresh.id]:fresh.to}}};
}
export function install(m,id,balance){return buyQuoted(m,balance,quoteBuild(m,id,balance,1));}
export function comparePart(receipt,m,id,level){
 if(!Array.isArray(receipt?.board)||receipt.board.length!==15||!valid(receipt.stake)||!positive(receipt.stake)||!valid(receipt.gross))return null;
 if(id!==null&&(!unlocked(m,id)||!valid(level)||!positive(level)))return null;
 const raw=scores(receipt.board,receipt.stake),meter=receipt.meter??0;
 if(!valid(meter))return null;
 const fitted=id===null?{...m,equipped:null}:{...m,equipped:id,levels:{...m.levels,[id]:level}};
 const originalBoost=valid(receipt.boost)&&compare(receipt.boost,1)>=0?mul(sub(receipt.boost,1),4):0;
 const outcome=applyHoney(applyPart({...raw,gross:roundMoney(add(add(raw.pay,raw.grand),meter))},fitted),originalBoost);
 const oldHoney=valid(receipt.cloverHoney)?receipt.cloverHoney:raw.cloverHoney;
 // Base feeding drops derive from this same historical payout size (never a wallet mutation).
 const earned=(gross,clover)=>add(clover,positive(gross)?positive(raw.grand)||positive(meter)||compare(gross,mul(10,receipt.stake))>=0?3:1:0);
 return {previous:{gross:receipt.gross,honey:earned(receipt.gross,oldHoney)},estimate:{gross:outcome.gross,honey:earned(outcome.gross,outcome.cloverHoney)}};
}
export const charged=m=>compare(m.pressure,PRESSURE)>=0;
export const collectPressure=(m,paws)=>paws>0?{...m,pressure:add(m.pressure,paws)}:m;
export function chargeBoard(m,rng=Math.random){
 if(!charged(m))return null;
 const board=drawBoard(rng);
 const ordinary=board.map((x,i)=>x===WILD||x===CLOVER||x===PAW||x===POT?-1:i).filter(i=>i>=0);
 const cell=ordinary.length?ordinary[Math.min(ordinary.length-1,Math.floor(rng()*ordinary.length))]:board.findIndex(x=>x===WILD);
 // A geometric feature icon is not replaced. The exceedingly rare all-feature board instead adds Wild in its center.
 board[cell>=0?cell:7]=WILD;
 return {board,workshop:{...m,pressure:sub(m.pressure,PRESSURE)}};
}
export function cloverDrops(result,m,{sidegrades=true}={}){
  const {equipped:id}=m,base=result.cloverHoney??0;
 if(!positive(base))return base;
 return id==='clover'?add(base,m.levels.clover):id==='double'&&sidegrades?add(base,mul(m.levels.double,2)):base;
}
export function applyPart(result,m,{sidegrades=true}={}){
 const {equipped:id}=m,p=result.pattern;let factor=0;
 if(id==='wild'&&p?.wild)factor=ratio(m.levels.wild,1,4);
 if(sidegrades&&id==='split'&&p?.wild)factor=mul(ratio(m.levels.split,1,4),p.wild);
 if(id==='super'&&p&&[SUPERCOMB,SUPERSALMON].includes(p.symbol))factor=ratio(m.levels.super,1,2);
 if(sidegrades&&id==='deep'&&p&&[SUPERCOMB,SUPERSALMON].includes(p.symbol))factor=ratio(m.levels.deep,3,4);
 const partExtra=roundMoney(mul(result.pay,factor));
 return {...result,cloverHoney:cloverDrops(result,m,{sidegrades}),part:id,partFactor:add(1,factor),partExtra,gross:roundMoney(add(result.gross,partExtra))};
}
