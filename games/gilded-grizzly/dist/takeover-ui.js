import {readTakeover,takeoverOpen,takeoverOccupies,offerTakeover,stageTakeover,startDefense,commitDefense,settleDefense,defensePattern,serveDefense,yieldDefense,leaveDefense,clearDen,quietDefense,shouldOfferDefense,takesReels,declineInvitation,DEFENSE_ROLLS,DEFENSE_WAIT} from './takeover.js';
const $=id=>document.getElementById(id);
const remaining=s=>DEFENSE_ROLLS-s.rolls;
const headlines={invite:'A paw on Button’s blanket',rolling:'Defend the den',rescue:'You won healing honey',won:'Button kept his den',lost:'Button lost the den',departure:'By the root'};
export function mountTakeover(hooks){
 let elapsed=0,practiceElapsed=null,leftAt=0,locked=false;
 const get=()=>readTakeover(hooks.get());
 const write=s=>hooks.put(s);
 const active=()=>takesReels(get());
 const occupying=()=>takeoverOccupies(get());
 function sync(){
  const s=get(),open=takesReels(s),on=takeoverOccupies(s),panel=$('den-defense');
  const f=s.phase;
  $('cub-stage').dataset.denTakeover=on?'active':'idle';
  $('cub-stage').dataset.denOutcome=on?f:'';
  $('cub-stage').dataset.denAttempts=String(s.rolls);
  $('defense-older').hidden=!on||f==='won'||f==='departure'&&leftAt>=16000;
  panel.hidden=!on;
  if(!on)return;
  $('defense-title').textContent=headlines[f]+(s.practice?' · practice':'');
  $('defense-detail').textContent=({
   invite:'An older cub wants the warm spot. Win a shape in four free spins to earn healing honey for Button.',
   rolling:remaining(s)+' of '+DEFENSE_ROLLS+' free spins left. Match a paying shape for healing honey. No Bear Bucks at stake.',
   rescue:'Give Button the honey before yielding the den. It won’t change your jar or Honey Run.',
   won:'The older cub backs out of the mouth. Button gets his paws back on his blanket.',
   lost:'The older cub takes the blanket spot. Button is sitting by the root.',
   departure:leftAt>=16000?'The older cub has gone. Check the corner when Button is ready.':'Sit with Button by the root. The cabinet is back to normal.'
  })[f];
  const show={start:f==='invite',ignore:f==='invite',yield:f==='invite'||open,serve:f==='rescue',sit:f==='lost'||f==='departure',leave:f==='lost'||f==='won',reclaim:f==='departure'&&leftAt>=16000};
  for(const [name,visible] of Object.entries(show)){
   const b=$('defense-'+name);b.hidden=!visible;b.disabled=(locked||hooks.bareBusy())||f==='rolling'&&s.pending;
  }
  if(open){
   $('spin').disabled=locked||hooks.bareBusy()||f!=='rolling'||s.pending;
   $('lever').disabled=$('spin').disabled;
   $('spin-hint').textContent=f==='rolling'?'Defend the den · no stake':f==='invite'?'Choose Help Button or yield':'Give Button the honey';
   $('charged-spin').hidden=true;$('spin-recovery').hidden=true;
   for(const id of ['cabinet-latch','feed','feed-more','custom-stake','demo','puzzle','replay-result']) $(id).disabled=true;
   $('cub-prompts').hidden=true;
   document.querySelectorAll('#stakes button').forEach(b=>{b.disabled=true;});
   const hold=$('hold-ticket');if(hold)hold.disabled=true;
  }
 }
 function speak(s){
  if(s.phase==='rolling')hooks.talk(s.rolls?'miss'+s.rolls:'start','wary');
  else if(s.phase==='invite')hooks.talk('invite','wary','wary');
  else if(s.phase==='rescue')hooks.talk('rescue','honey');
  else if(s.phase==='won')hooks.talk('won','honey','idle');
  else if(s.phase==='lost')hooks.talk('lost','loss','loss');
 }
 function change(fn,{talk=true,focus}={}){
  const s=get(),next=fn(s);if(next===s)return;
  write(next);hooks.draw();if(talk)speak(next);
  if(focus)$(focus)?.focus({preventScroll:true});
 }
 $('defense-ignore').onclick=()=>change(declineInvitation,{talk:false,focus:'spin'});
 $('defense-start').onclick=()=>{if(hooks.available())change(startDefense,{focus:'spin'});};
 $('defense-yield').onclick=()=>{if(!locked&&!hooks.bareBusy())change(yieldDefense,{focus:'defense-sit'});};
 $('defense-serve').onclick=()=>{
  if(locked||hooks.bareBusy())return;
  change(serveDefense,{focus:'defense-leave'});if(get().phase==='won')hooks.munch();
 };
 $('defense-sit').onclick=()=>hooks.talk('sit','wary','idle');
 $('defense-leave').onclick=()=>{
  leftAt=0;change(leaveDefense,{talk:false,focus:'spin'});hooks.restoreBoard();
 };
 $('defense-reclaim').onclick=()=>{
  if(leftAt<16000)return;change(clearDen,{talk:false,focus:'spin'});hooks.talk('reclaim','idle');
 };
 async function spin(){
  const s=get();if(s.phase!=='rolling'||s.pending||locked||hooks.bareBusy())return;
  const next=commitDefense(s);if(next===s)return;
  locked=true;write(next);hooks.draw();
  try{
   await hooks.roll(next.board);
   const settled=settleDefense(get());write(settled);hooks.result(settled,defensePattern(settled));speak(settled);
  }finally{
   locked=false;hooks.draw();
   const phase=get().phase;
   $(phase==='rescue'?'defense-serve':phase==='lost'?'defense-sit':'spin')?.focus({preventScroll:true});
  }
 }
 function boot(){
  const s=get();
  if(s.pending){
   const done=settleDefense(s);write(done);hooks.setBoard(done.board);hooks.result(done,defensePattern(done));speak(done);
  }else if(s.board&&(takeoverOpen(s)||s.phase==='lost'||s.phase==='won')){
   hooks.setBoard(s.board);hooks.result(s,defensePattern(s));speak(s);
  }else if(takeoverOpen(s))speak(s);
  sync();
 }
 function tick(ms=1100){
  if(document.hidden||$('modal').open)return false;
  const s=get();
  if(s.phase==='departure'&&leftAt<16000){leftAt+=ms;if(leftAt>=16000)sync();}
  if(s.phase!=='rest'||s.disabled)return occupying();
  const practicing=hooks.isPractice();
  if(!practicing)practiceElapsed=null;
  if(practicing&&practiceElapsed===null)return false;
  if(practicing)practiceElapsed+=ms;else elapsed+=ms;
  if(shouldOfferDefense(s,{elapsed:practicing?practiceElapsed:elapsed,available:hooks.available(),guest:hooks.hasGuest(),safe:hooks.safeMoment()})){
   change(offerTakeover);return true;
  }
  return false;
 }
 return {active,occupying,inFlight:()=>locked,sync,spin,tick,boot,
  rehearseArrival(){if(!hooks.isPractice()||!hooks.available())return;leftAt=0;practiceElapsed=DEFENSE_WAIT-1100;change(()=>({...readTakeover(),practice:'natural'}),{talk:false});},
  practice(mode){if(!hooks.available())return;leftAt=0;change(s=>stageTakeover(s,mode),{focus:'defense-start'});},
  quiet(disabled){change(s=>quietDefense(s,disabled),{talk:false});}};
}
