// The caption rail never drives play, draw selection, sound, or a transaction.
const HOLD={ambient:1450,outcome:1850,prop:2350,tap:2200,answer:2650,ask:2200,manual:1850,special:2750,followup:1600};
const PROTECTED=new Set(['prop','tap','answer','outcome','special','manual','followup']);

export const startConversation=()=>({kind:'ambient',at:-Infinity,until:-Infinity});

export function speakDecision(current,kind,now,{propActive=false}={}){
 const old=current??startConversation();
 const holding=now<old.until;
 const age=now-old.at;
 // Intentional taps/answers may respond now; use the pose-less path for a held item.
 const direct=['tap','answer','manual','prop'].includes(kind);
 // Special physical/bonus events can interrupt ordinary reel patter, not a
 // recently issued direct reply. A suppressed caption is never queued stale.
 const skip=(!direct&&propActive&&kind!=='special')
  ||(holding&&!direct&&(
    (kind==='special'&&['prop','tap','answer','special'].includes(old.kind)&&age<950)
    ||(kind==='outcome'&&PROTECTED.has(old.kind))
    ||(kind==='followup'&&(['tap','answer','special','outcome','followup'].includes(old.kind)||age<650))
    ||(['ambient','ask'].includes(kind))
  ));
 return skip?{accepted:false,keep:old}
   :{accepted:true,keep:{kind,at:now,until:now+(HOLD[kind]??HOLD.manual)}};
}

export function honeyWindow({offerKind,hasHoney,phase,propActive,locked,now,conversation}){
 return hasHoney&&!locked&&!propActive&&phase==='ready'&&['pending','later'].includes(offerKind)&&now>=(conversation?.until??0);
}

export function ordinaryPaidCue(r,voice,classification){
 if(r.grand)return 'fullWin';
 if(r.tier>=0)return 'tierWin';
 if(r.honeyBroke&&r.cloverHoney)return 'cloverBreak';
 if(r.honeyBroke)return 'breakStreak';
 if(r.cloverHoney&&!r.gross&&!r.bonus)return 'cloverHit';
 if(r.charged&&['profit','big'].includes(classification))return 'charge';
 if(r.bonus)return '';
 return classification==='big'||voice==='settled'?classification:'';
}

export function bonusBoardCue(b){
 if(b.grand)return 'grand';
 if(b.extensions)return 'more';
 if(b.pawprints){if(b.bonus.paws===6)return 'pawLast';if(b.bonus.paws===5)return 'near';return 'paw';}
 if(b.cloverHoney)return 'cloverHit';
 if(b.pattern)return 'match';
 return '';
}
