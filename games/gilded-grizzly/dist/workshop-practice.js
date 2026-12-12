import {paidSpin,initial,illustrative,WILD,SUPERCOMB} from './engine.js';
import {readWorkshop,noteBlueprints,applyPart} from './workshop.js';
import {applyHoney} from './honey-boost.js';
const twoWilds=illustrative.wild.map((v,i)=>i===10?WILD:v);
const choose=(board,stake=10,tier=-1)=>paidSpin({...initial(),stake},()=>{throw TypeError('Practice receipt must not draw');},[...board],tier);

export const WORKSHOP_RECEIPTS=Object.freeze({
 zero:'Plain zero return',
 partial:'Partial return · Tree Climb',
 clover:'Three Clovers · honey only',
 dual:'Two Wilds + Super Honeycomb',
 jackpot:'Independent Mini jackpot',
 grand:'Super Honeycomb · independent Grand'
});
export function workshopPracticeSeed(){
 let workshop=readWorkshop({levels:{clover:1,wild:1,super:1},equipped:'wild',pressure:12});
 for(const board of [illustrative.clover,illustrative.clover,illustrative.clover,twoWilds,illustrative.wild]){
  workshop=noteBlueprints(workshop,choose(board));
 }
 return {workshop,balance:10000.43,stake:10,honey:5,honeyPips:4};
}
export function workshopPracticeReceipt(key,workshop){
 let raw;
 switch(key){
  case 'zero':raw=choose(illustrative.loss);break;
  case 'partial':raw=choose(illustrative.vertical.map((v,i)=>[0,5,10].includes(i)?10:v));break;
  case 'clover':raw=choose(illustrative.clover);break;
  case 'dual':raw=choose(twoWilds);break;
  case 'jackpot':raw=choose(illustrative.loss,10,0);break;
  case 'grand':raw=choose(Array(15).fill(SUPERCOMB));break;
  default:return null;
 }
 return {...applyHoney(applyPart(raw,workshop),4),kind:'paid',practiceReceipt:true};
}
