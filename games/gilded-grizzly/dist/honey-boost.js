import {add,sub,positive,minimum,mul,ratio,valid,whole,roundMoney} from './wide-number.js';
// Eight visible diamonds are purely decorative. The actual feed counter has no game cap.
export const GAUGE_PIPS=8;
export const pips=n=>valid(n)&&positive(n)?whole(n):0;
export const multiplier=n=>add(1,ratio(pips(n),1,4));
export const winRun=n=>pips(n);
export function applyHoney(result,honeyPips){
 const fed=pips(honeyPips),boost=multiplier(fed);
 const basePay=result.pay, honeyExtra=roundMoney(mul(add(basePay,result.partExtra??0),ratio(fed,1,4)));
 return {...result,basePay,honeyExtra,boost,gross:roundMoney(add(result.gross,honeyExtra))};
}
export function afterPaid(result,oldPips,oldStreak){
 // A small return or break-even counts for Button even though the player did not profit.
 const win=positive(result.gross);
 return {honeyPips:win?pips(oldPips):0,paidStreak:win?winRun(add(winRun(oldStreak),1)):0,broke:!win&&(positive(pips(oldPips))||positive(winRun(oldStreak)))};
}
export function serveHoney(state,wanted){
 const amount=minimum(pips(state.honey),pips(wanted));
 return {amount,honey:sub(state.honey,amount),fed:add(state.fed,amount),honeyPips:pips(add(pips(state.honeyPips),amount))};
}
