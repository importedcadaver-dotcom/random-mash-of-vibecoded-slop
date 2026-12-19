import {add,compare,exact,positive,roundMoney,sub,valid} from './wide-number.js';

const amt=v=>valid(v)&&compare(v,0)>=0?v:0;
const clean=s=>typeof s==='string'?s.slice(0,40):'';
export function brassReceipt(r,{partName='',meterName=''}={}){
 if(!r||r.kind!=='paid'||!valid(r.gross)||!valid(r.stake))return null;
 const money=[['Pattern'+(clean(r.pattern?.name)?' · '+clean(r.pattern.name):''),amt(r.pay)]];
 for(const [label,v] of [[clean(partName)||'Fitted part',r.partExtra],['Honey Run',r.honeyExtra],['Grizzly Grand',r.grand],[clean(meterName)||'Independent meter',r.meter]]){
  if(positive(amt(v)))money.push([label,v]);
 }
 const components=roundMoney(money.reduce((sum,x)=>add(sum,x[1]),0));
 const diff=roundMoney(sub(r.gross,components));
 if(positive(diff))money.push(['Other return · detail not recorded',diff]);
 if(compare(diff,0)<0)return {entries:[],gross:exact(r.gross),spent:exact(r.stake),net:exact(roundMoney(sub(r.gross,r.stake))),food:exact(amt(r.cloverHoney)),legacy:true};
 return {entries:money.map(([k,v])=>[k,exact(v)]),gross:exact(r.gross),spent:exact(r.stake),net:exact(roundMoney(sub(r.gross,r.stake))),food:exact(amt(r.cloverHoney)),legacy:positive(diff)};
}
