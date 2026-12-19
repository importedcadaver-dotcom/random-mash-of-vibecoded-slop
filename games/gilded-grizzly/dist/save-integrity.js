import {holdPending,validHoldSnapshot} from './hold-ticket.js';
import {validPendingFree} from './free-settlement.js';
import {SYMBOLS,TIERS} from './engine.js';
import {isWhole,positive,valid,compare} from './wide-number.js';

const amount=n=>valid(n)&&compare(n,0)>=0;
const stake=n=>amount(n)&&isWhole(n)&&positive(n);
const counter=n=>Number.isSafeInteger(n)&&n>=0;
const board=b=>Array.isArray(b)&&b.length===15&&b.every(x=>Number.isInteger(x)&&x>=0&&x<SYMBOLS.length);
const pools=p=>Array.isArray(p)&&p.length===4&&p.every(amount);
const bonus=b=>!!b&&stake(b.stake)&&counter(b.left)&&counter(b.ran)&&counter(b.paws)&&b.paws<7&&amount(b.total);
const pattern=p=>p==null||(typeof p==='object'&&Number.isInteger(p.symbol)&&p.symbol>=0&&p.symbol<SYMBOLS.length&&
 Array.isArray(p.cells)&&p.cells.every(x=>Number.isInteger(x)&&x>=0&&x<15)&&amount(p.mult));
const tier=t=>t==null||Number.isInteger(t)&&t>=-1&&t<TIERS.length;
const meter=r=>tier(r?.tier)&&(r?.meter==null||amount(r.meter)&&(!positive(r.meter)||Number.isInteger(r.tier)&&r.tier>=0));
const receiptDetail=r=>r==null||(typeof r==='object'&&(!r.board||board(r.board))&&pattern(r.pattern)&&meter(r));
const receipt=r=>!!r&&typeof r.name==='string'&&amount(r.gross)&&amount(r.spent)&&receiptDetail(r.result);
const latest=r=>r==null||(typeof r==='object'&&amount(r.gross)&&amount(r.stake??0)&&receiptDetail(r));
const paid=r=>!!r&&board(r.board)&&stake(r.stake)&&amount(r.gross)&&pools(r.pools)&&pattern(r.pattern)&&meter(r);

export function inspectSave(raw){
 if(raw===null)return {kind:'empty',value:null};
 if(typeof raw!=='string')return {kind:'invalid',value:null};
 try{
  const s=JSON.parse(raw);
  if(!s||s.v!==1||!stake(s.stake)||!amount(s.balance)||!pools(s.pools)||
    (s.board!=null&&!board(s.board))||
    (s.history!=null&&(!Array.isArray(s.history)||!s.history.every(receipt)))||!latest(s.last)||
    (s.bonus!=null&&!bonus(s.bonus))||
    (s.stage==='paid'&&!paid(s.pending))||
    (s.pending!=null&&s.stage!=='paid')||
    !validHoldSnapshot(s.hold)||
    (holdPending(s.hold)&&(s.pending||s.pendingFree||s.bonus))||
    (s.pendingFree!=null&&(!bonus(s.pendingFree.bonus)||!validPendingFree(s.bonus,s.pendingFree))))
   return {kind:'invalid',value:null};
  return {kind:'ready',value:s};
 }catch{return {kind:'invalid',value:null};}
}

export function writeGuard({loaded,current,protectedSave}){
 if(protectedSave)return 'protected';
 if(current!==loaded)return 'newer';
 return 'write';
}

/** Claim one writer for this origin. Other open tabs remain honest read-only views. */
export function claimWriter(manager,onLease){
 if(typeof manager?.request!=='function'){onLease('fallback');return ()=>{};}
 let release,done=false;
 const hold=new Promise(resolve=>{release=resolve;});
 try{
  Promise.resolve(manager.request('gilded-grizzly:save-writer:v1',{mode:'exclusive',ifAvailable:true},async lock=>{
   if(done)return;
   if(!lock){onLease('read-only');return;}
   onLease('writer');await hold;
  })).catch(()=>{if(!done)onLease('fallback');});
 }catch{if(!done)onLease('fallback');}
 return ()=>{done=true;release();};
}
