import {restoreWords} from './spoken.js';
// Button observes the cabinet after events occur. This module does not import or modify the slot engine.
const cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const PROPS=Object.freeze({
 water:'Water', milk:'Milk bottle', meat:'Salmon bite', bedding:'Blanket + pillow', puff:'Vape'
});
export const GOALS=Object.freeze({
 honey:'Waiting for honey', vape:'Looking for his vape', drink:'Looking for a drink', snack:'Looking for a snack',
 nap:'Making a nap spot', play:'Wants company', watch:'Watching the reels'
});
export const PREFERENCES=['Honey','Vape','The player','Gambling','Money','Sleep','Mama','Sibling','Other foods'];
const observations=new Set(['shelf','sit','guest','arrange','clover','stake','spin','paid','bonusStart','bonusEnd','pause','resume','paw','replay','stats','guide','paytable','sound','refill','short','visit','tap','pat','toy','hide','feed','wait','later','refuse','skip','pass','water','milk','meat','bedding','puff','awake','idle','return']);
export function makeMind(now=0){
 return {v:1,seen:0,at:now,attention:65,energy:78,thirst:18,hunger:22,
  warmth:52,mood:0,lastPuff:now,goal:'watch',lossRun:0,blankRun:0,waiting:false,waitStep:0,busyMemory:'',
  lastGift:'',lastShape:'',lastBear:'',lastNet:0,lastOffer:'',lastProp:'',lastStake:10,
  counts:{},history:[],recent:[],spoken:[]};
}
export function readMind(value,now=0){
 if(value?.v!==1)return makeMind(now);
 const d=makeMind(now);
 for(const k of ['seen','at','attention','energy','thirst','hunger','warmth','mood','lossRun','blankRun','waitStep','lastNet','lastStake','lastPuff'])
  if(Number.isFinite(value[k])) d[k]=value[k];
 for(const k of ['goal','lastGift','lastShape','lastBear','lastOffer','lastProp','busyMemory'])
  if(typeof value[k]==='string')d[k]=value[k].slice(0,42);
 if(!Object.hasOwn(GOALS,d.goal))d.goal='watch';
 if(typeof value.lastStake==='string')d.lastStake=value.lastStake;
 if(typeof value.lastNet==='string')d.lastNet=value.lastNet;
 d.waiting=value.waiting===true;d.spoken=restoreWords(value.spoken??value.recent?.filter?.(x=>typeof x==='string').map(x=>[x,1]));
 if(value.counts&&typeof value.counts==='object')for(const k of observations)if(Number.isFinite(value.counts[k]))d.counts[k]=cap(value.counts[k],0,999999);
 if(Array.isArray(value.history))d.history=value.history.filter(x=>observations.has(x?.kind)).slice(-24);
 if(Array.isArray(value.recent))d.recent=value.recent.filter(x=>typeof x==='string').slice(-4);
 return d;
}
export function chooseGoal(m,{honey=0}={}){
 if(m.waiting&&honey>0&&m.lastOffer!=='refuse')return 'honey';
 if(m.energy<36)return 'nap';
 if(m.thirst>51)return 'drink';
 if(m.hunger>57)return 'snack';
 if(m.at-m.lastPuff>115000&&m.counts.idle>=4&&(m.counts.visit??0)+(m.counts.tap??0)>0)return 'vape';
 if(m.attention<38)return 'play';
 return 'watch';
}
export function behavior(m){
 return {honey:null,nap:'bedding',drink:'water',snack:'meat',play:'toy',vape:'puff',watch:null}[m.goal]??null;
}
export function notice(prev,kind,data={},now=0){
 if(!observations.has(kind))return prev;
 const m={...prev,counts:{...prev.counts},history:[...prev.history]};
 const elapsed=m.at?cap((now-m.at)/1000,0,120):0;
 m.at=now;m.seen++;m.counts[kind]=(m.counts[kind]??0)+1;
 m.thirst+=elapsed*.13;m.hunger+=elapsed*.1;m.energy-=elapsed*.075;m.attention-=elapsed*.21;
 const change=(k,n)=>m[k]+=n;
 switch(kind){
  case 'stake':m.lastStake=data.stake??m.lastStake;break;
  case 'spin':change('energy',-3);change('thirst',4);change('hunger',2);change('attention',-4);break;
  case 'paid': {
   m.lastNet=data.net??0;m.lastShape=data.shape??'';m.lastBear=data.bear??'';
   m.lossRun=m.lastNet<0?m.lossRun+1:0;
   m.blankRun=data.gross===0?m.blankRun+1:0;
   if(data.honeyEarned){m.waiting=true;m.waitStep=0;m.lastOffer='pending';}
   else if(m.waiting) m.waitStep++;
   change('mood',m.lastNet>0?13:m.lastNet===0?0:-5);
   break;
  }
  case 'bonusStart':change('mood',8);break;
  case 'clover':case 'bonusEnd':m.waiting=true;m.lastOffer='pending';m.waitStep=0;break;
  case 'paw':change('attention',2);change('energy',-1);break;
  case 'feed':m.lastOffer='fed';m.lastGift='honey';m.waiting=false;change('hunger',-Math.min(88,29+Math.max(0,(data.amount??1)-1)*8));change('mood',Math.min(28,12+2*(data.amount??1)));change('attention',12);break;
  case 'wait':m.waitStep++;break;
  case 'skip':m.lastOffer='skip';m.waiting=false;m.waitStep=0;break;
  case 'pass':m.waiting=false;m.waitStep=0;break;
  case 'later':m.lastOffer='later';m.waiting=data.honey>0;m.waitStep=0;change('mood',-3);break;
  case 'refuse':m.lastOffer='refuse';m.waiting=false;change('mood',-16);break;
  case 'guest':change('attention',12);break;
  case 'sit':change('attention',20);change('mood',8);break;
  case 'shelf':case 'arrange':case 'visit':case 'pat':case 'toy':case 'hide':case 'tap':change('attention',13);change('mood',5);break;
  case 'water':m.lastProp=kind;change('thirst',-66);break;
  case 'milk':m.lastProp=kind;change('thirst',-52);change('hunger',-26);change('mood',5);break;
  case 'meat':m.lastProp=kind;change('hunger',-69);break;
  case 'bedding':m.lastProp=kind;change('energy',49);change('warmth',34);break;
  case 'puff':m.lastProp=kind;m.lastPuff=now;change('attention',-3);break;
  case 'awake':change('mood',-3);break;
 }
 for(const k of ['attention','energy','thirst','hunger','warmth'])m[k]=cap(m[k],0,100);
 m.mood=cap(m.mood,-40,40);
 if(!['idle','spin','paw'].includes(kind)){
  m.history.push({kind,at:now,detail:String(data.detail??'').slice(0,75)});
  m.history=m.history.slice(-24);
 }
 m.goal=chooseGoal(m,{honey:data.honey});
 return m;
}
