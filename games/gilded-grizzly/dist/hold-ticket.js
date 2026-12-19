import {SYMBOLS,drawBoard,bestPattern,round} from './engine.js';
import {valid,isWhole,positive,normalize,add} from './wide-number.js';

export const HOLD_INTERVAL=25;
const empty=()=>({progress:0,serial:0,ticket:null});
const boardOkay=b=>Array.isArray(b)&&b.length===15&&b.every(n=>Number.isInteger(n)&&n>=0&&n<SYMBOLS.length);
const stakeOkay=n=>valid(n)&&isWhole(n)&&positive(n);
const cellOkay=i=>Number.isInteger(i)&&i>=0&&i<15;
/** Reject a malformed saved preview/commit rather than granting it a fresh draw. */
export function validHoldSnapshot(value){
 if(value==null)return true;
 if(typeof value!=='object'||Array.isArray(value))return false;
 const t=value.ticket;if(t==null)return true;
 if(!Number.isSafeInteger(t.id)||t.id<1||t.id!==value.serial||!stakeOkay(t.stake))return false;
 if(t.first!=null&&!boardOkay(t.first))return false;
 if(t.pick!=null&&(!boardOkay(t.first)||!cellOkay(t.pick)))return false;
 if(t.final==null)return t.held==null;
 return boardOkay(t.first)&&boardOkay(t.final)&&cellOkay(t.held)&&t.final[t.held]===t.first[t.held];
}
export function readHold(value) {
 if(!value||typeof value!=='object')return empty();
 const h=empty();
 if(Number.isInteger(value.progress))h.progress=Math.max(0,Math.min(HOLD_INTERVAL-1,value.progress));
 if(Number.isSafeInteger(value.serial)&&value.serial>=0)h.serial=value.serial;
 const t=value.ticket;
 if(!t||!Number.isSafeInteger(t.id)||t.id<1||t.id!==h.serial||!stakeOkay(t.stake))return h;
 const first=boardOkay(t.first)?[...t.first]:null;
 const pending=first&&boardOkay(t.final)&&cellOkay(t.held)&&t.final[t.held]===first[t.held];
 h.ticket={id:t.id,stake:normalize(t.stake),first,pick:first&&cellOkay(t.pick)?t.pick:null,held:pending?t.held:null,final:pending?[...t.final]:null};
 return h;
}

export function accrueHold(value,{stake,charged=false,cheated=false}={}) {
 const h=readHold(value);
 if(!stakeOkay(stake)||charged||cheated)return h;
 if(h.progress<HOLD_INTERVAL-1)return {...h,progress:h.progress+1};
 if(h.ticket||h.serial===Number.MAX_SAFE_INTEGER)return h;
 return {progress:0,serial:h.serial+1,ticket:{id:h.serial+1,stake:normalize(stake),first:null,pick:null,held:null,final:null}};
}

function sideRandom(){
 return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
}
export function openHold(value,rng=sideRandom){
 const h=readHold(value);
 if(!h.ticket||h.ticket.first)return h;
 return {...h,ticket:{...h.ticket,first:drawBoard(rng)}};
}
export function chooseHold(value,id,pick){
 const h=readHold(value),t=h.ticket;
 if(!t?.first||t.final||t.id!==id||!cellOkay(pick))return null;
 return {...h,ticket:{...t,pick}};
}
export function commitHold(value,id,held,rng=sideRandom){
 const h=readHold(value),t=h.ticket;
 if(!t?.first||t.final||t.id!==id||!cellOkay(held))return null;
 let index=0;const final=drawBoard(()=>index++===held?0:rng());
 final[held]=t.first[held];
 return {...h,ticket:{...t,pick:held,held,final}};
}
export function holdPending(value){return !!value?.ticket?.final;}

export function finishHold(state){
 const h=readHold(state.hold),t=h.ticket;
 if(!t?.final)return null;
 let pattern=bestPattern(t.final,t.stake);
 if(pattern&&!positive(pattern.pay))pattern=null;
 if(pattern?.id==='full')pattern={...pattern,name:'Full board (base shape)'};
 const gross=pattern?.pay??0;
 const entry={name:'Hold Ticket',gross,spent:0,result:{kind:'hold',ticketId:t.id,baseStake:t.stake,held:t.held,
   first:t.first,board:t.final,pattern,pay:gross}};
 return {hold:{...h,ticket:null},balance:round(add(state.balance,gross)),entry};
}
