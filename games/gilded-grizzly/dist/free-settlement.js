import {CLOVER,SYMBOLS,freeSpin,round} from './engine.js';
import {valid,isWhole,compare,add} from './wide-number.js';

const eq=(a,b)=>valid(a)&&valid(b)&&compare(a,b)===0;
const validBoard=board=>Array.isArray(board)&&board.length===15&&board.every(s=>Number.isInteger(s)&&s>=0&&s<SYMBOLS.length);

/** A committed board must be the single next transition of the saved bonus, never a second claim. */
export function validPendingFree(bonus,pending){
 if(!bonus||!pending?.bonus||!Number.isSafeInteger(bonus.left)||bonus.left<1||!validBoard(pending.board))return false;
 try{
  const expected=freeSpin(bonus,undefined,pending.board),next=pending.bonus;
  const clover=pending.cloverHoney??0;
  return eq(expected.bonus.stake,next.stake)&&expected.bonus.ran===next.ran&&expected.bonus.left===next.left&&
   expected.bonus.paws===next.paws&&eq(expected.bonus.total,next.total)&&eq(expected.pay,pending.pay)&&
   eq(expected.grand,pending.grand)&&expected.extensions===pending.extensions&&
   valid(clover)&&isWhole(clover)&&compare(clover,0)>=0&&
   (compare(clover,0)===0||pending.board.filter(symbol=>symbol===CLOVER).length>=3);
 }catch{return false;}
}

/** The pending roll is consumed, including any earned clover, in one durable replacement. */
export function settleCommittedFree(state,paused){
 const b=state.pendingFree;
 if(!validPendingFree(state.bonus,b))return null;
 return {...state,bonus:{...b.bonus,paused:paused===true},board:[...b.board],pendingFree:null,
  honey:add(state.honey??0,b.cloverHoney??0)};
}

/** Final bank and completion gift settle together; an exhausted bonus never needs another roll. */
export function closeExhaustedFree(state){
 const b=state.bonus;
 if(!b||b.left!==0||state.pendingFree)return null;
 const entry={name:'Honey Pot Free Spins',gross:b.total,spent:0};
 return {...state,balance:round(add(state.balance,b.total)),bonus:null,pendingFree:null,stage:'ready',
  belly:(state.belly??0)+1,honey:add(state.honey??0,3),last:{kind:'bonus',gross:b.total,stake:0},
  history:[entry,...(state.history??[])].slice(0,30)};
}
