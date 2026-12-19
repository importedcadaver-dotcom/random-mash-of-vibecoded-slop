import {bestPattern,drawBoard,SYMBOLS} from './engine.js';
import {positive} from './wide-number.js';

export const DEFENSE_ROLLS=4;
export const DEFENSE_WAIT=12*60*1000;
export function shouldOfferDefense(s,{elapsed,available,guest,safe}){
 return s.phase==='rest'&&!s.disabled&&elapsed>=DEFENSE_WAIT&&available&&!guest&&safe;
}

const phases=new Set(['rest','invite','rolling','rescue','won','lost','departure','closed']);
const safeBoard=value=>Array.isArray(value)&&value.length===15&&value.every(x=>Number.isInteger(x)&&x>=0&&x<SYMBOLS.length)?value.slice():null;

export function readTakeover(value){
 const v=value??{},board=safeBoard(v.board),phase=phases.has(v.phase)?v.phase:'rest';
 return {phase:phase==='rolling'&&v.pending===true&&!board?'closed':phase,
  rolls:Number.isInteger(v.rolls)?Math.max(0,Math.min(DEFENSE_ROLLS,v.rolls)):0,
  board,pending:phase==='rolling'&&!!board&&v.pending===true,
  disabled:v.disabled===true,outcome:v.outcome==='won'||v.outcome==='lost'?v.outcome:null,
  practice:['win','loss','natural'].includes(v.practice)?v.practice:null,
  finishCount:Number.isSafeInteger(v.finishCount)?Math.max(0,v.finishCount):0};
}
export function takeoverOpen(s){return !!s&&['invite','rolling','rescue'].includes(s.phase);}
export function takesReels(s){return !!s&&['rolling','rescue'].includes(s.phase);}
export function declineInvitation(s){return s.phase==='invite'?{...s,phase:'closed',outcome:null}:s;}
export function takeoverOccupies(s){return !!s&&['invite','rolling','rescue','won','lost','departure'].includes(s.phase);}
export function offerTakeover(s){return s.phase==='rest'&&!s.disabled?{...s,phase:'invite'}:s;}
export function stageTakeover(s,practice){
 return ['win','loss','natural'].includes(practice)?{...readTakeover(),phase:'invite',practice,finishCount:s.finishCount}:offerTakeover(s);
}
export function startDefense(s){return s.phase==='invite'?{...s,phase:'rolling',rolls:0,board:null,pending:false}:s;}
const testWin=Object.freeze([0,0,0,9,11,4,5,6,7,8,9,10,13,15,16]);
const testLoss=Object.freeze([0,1,2,3,4,3,4,5,6,7,6,7,8,9,10]);
const sideRandom=()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
export function commitDefense(s,rng=sideRandom){
 if(s.phase!=='rolling'||s.pending||s.rolls>=DEFENSE_ROLLS)return s;
 const board=s.practice==='win'?[...testWin]:s.practice==='loss'?[...testLoss]:drawBoard(rng);
 return {...s,rolls:s.rolls+1,board,pending:true};
}
export function defensePattern(s){return s.board?bestPattern(s.board,1):null;}
export function settleDefense(s){
 if(s.phase!=='rolling'||!s.pending||!s.board)return s;
 const hit=positive(defensePattern(s)?.pay??0);
 return {...s,pending:false,phase:hit?'rescue':s.rolls>=DEFENSE_ROLLS?'lost':'rolling',
  outcome:!hit&&s.rolls>=DEFENSE_ROLLS?'lost':s.outcome};
}
export function serveDefense(s){
 return s.phase==='rescue'?{...s,phase:'won',outcome:'won'}:s;
}
export function yieldDefense(s){
 return takeoverOpen(s)&&!s.pending?{...s,phase:'lost',outcome:'lost'}:s;
}
export function leaveDefense(s){
 return s.phase==='lost'?{...s,phase:'departure'}:s.phase==='won'?{...s,phase:'closed',finishCount:s.finishCount+1}:s;
}
export function clearDen(s){
 return s.phase==='departure'?{...s,phase:'closed',finishCount:s.finishCount+1}:s;
}
export function quietDefense(s,disabled){
 if(takesReels(s))return s;
 return {...(disabled?declineInvitation(s):s),disabled:!!disabled};
}
