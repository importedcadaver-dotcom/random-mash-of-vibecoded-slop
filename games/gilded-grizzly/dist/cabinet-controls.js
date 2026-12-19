import {compare} from './wide-number.js';
export function columnSlots(c){
 return Number.isInteger(c)&&c>=0&&c<5 ? [c,c+5,c+10] : [];
}
export function makeReelBrakes(board,onStop){
 const fixed=board.slice(), stopped=new Set();
 return {
  early(c){
   const slots=columnSlots(c);
   if(!slots.length||stopped.has(c))return false;
   stopped.add(c);onStop(c,slots.map(i=>[i,fixed[i]]),[...stopped]);return true;
  },
  get done(){return stopped.size===5;}
 };
}
export function settlementTone(returned,stake){
 return compare(returned,0)===0?'blank':compare(returned,stake)<0?'return':compare(returned,stake)===0?'even':'profit';
}
export function readCeremony(storage){
 try{return storage.getItem('gilded-grizzly-full-ceremony')==='true';}catch{return false;}
}
export function pawProgress(paws){
 const p=Math.min(6,Math.max(0,Number.isInteger(paws)?paws:0));
 return Array.from({length:7},(_,i)=>i<p?'filled':p>=4&&i===p?'next':'idle');
}
