import {DRY_CORNER_LINES} from './dry-corner-lines.js';
import {brassReceipt} from './brass-receipt.js';
import {settleCommittedFree,closeExhaustedFree} from './free-settlement.js';
import {inspectSave,writeGuard,claimWriter} from './save-integrity.js';
import {readBeats,addBeat,denCallback,DEFENSE_WORDS} from './button-receipts.js';
import {mountTakeover} from './takeover-ui.js';
import {makeReelBrakes,settlementTone,readCeremony,pawProgress} from './cabinet-controls.js';
import {readHold,accrueHold,openHold,chooseHold,commitHold,holdPending,finishHold,HOLD_INTERVAL} from './hold-ticket.js';
import {ITEMS,GUESTS,readDen,invite,nudge,placeItems,finishDrink,finishRoll,nestBlanket,lineThree,sitPlace,visitorDue,creekActive,shouldOfferCreek,introduceCreek,creekChoice,advanceCreek,advanceCreekCooldown,advanceDryCorner,FEATURED_VISIT_DELAY} from './den.js';
import {DEN_LIFE} from './button-den-life.js';
import {PARTS,PRESSURE,readWorkshop,priceFor,unlocked,noteBlueprints,quoteBuild,maxBuild,buyQuoted,comparePart,charged,collectPressure,chargeBoard,cloverDrops,applyPart} from './workshop.js';
import {WORKSHOP_RECEIPTS,workshopPracticeSeed,workshopPracticeReceipt} from './workshop-practice.js';
import {add,sub,mul,ratio,whole,isWhole,valid,positive,compare,normalize,exact,pretty as prettyAmount,inputWhole,isWide} from './wide-number.js';
import {reelLine} from './button-reels.js';
import {startConversation,speakDecision,honeyWindow,ordinaryPaidCue,bonusBoardCue} from './button-conversation.js';
import {spokenGroup,reelVoiceKey,returnVoiceKey,readOffer,reconcileOffer,advanceOffer,tapResponse,roundVoicePhase,voicePace} from './button-peripheral.js';
import {PROPS,GOALS,makeMind,readMind,notice,behavior} from './button-mind.js';
import {pickWords,recordWords} from './spoken.js';
import {GAUGE_PIPS,pips,multiplier,winRun,applyHoney,afterPaid,serveHoney} from './honey-boost.js';
import {sceneLine,stageFor} from './button-scenes.js';
import {stage,STAGE_POSES,poseFor} from './cub-stage.js';
import {MOMENTS,newButton} from './button.js';
import {KEEPSAKES,addKeepsake,summarize,FAMILY_NOTES} from './lodge.js';
import {CabinetAudio} from './sound.js';
import {SYMBOLS,STAKES,START,PATTERNS,SHAPES,TIERS,WEIGHTS,FREE_WEIGHTS,TOP,PAW,POT,WILD,CLOVER,RATE,initial,
 scores,paidSpin,freeSpin,makeBonus,jackpotAmount,isBig,illustrative,round} from './engine.js';
const $=s=>document.querySelector(s);
const key='gilded-grizzly-save-v1';
const sfx=new CabinetAudio(status=>{
 const b=$('#sound-toggle');if(!b)return;
 b.dataset.audioState=status.state;if(status.cue)b.dataset.soundCue=status.cue;
});
function soundControls(){
 const b=$('#sound-toggle');
 b.textContent=sfx.prefs.enabled?'Sound on':'Sound off';
 b.setAttribute('aria-pressed',String(sfx.prefs.enabled));
}
function flipSound(){
 sfx.set(!sfx.prefs.enabled);soundControls();
 if(sfx.prefs.enabled){void sfx.unlock();sfx.play('select');}
 cabinetNote('sound',sfx.prefs.enabled?'soundOn':'soundOff');
}

const art=id=>'./assets/'+id+'.webp', bear=id=>'./assets/button-'+id+'.webp';
const format=n=>prettyAmount(n??0), signed=n=>compare(n,0)<0?'−'+format(sub(0,n)):'+'+format(n);
const num=(n,f=0)=>(Number.isFinite(n)?n:f);
let fullCeremony=false, activeBrakes=null;
try{fullCeremony=readCeremony(window.localStorage);}catch{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scaled=n=>reduced?Math.min(n,110):n;
const sleep=ms=>new Promise(r=>setTimeout(r,scaled(ms)));
const image=(src,alt='')=>Object.assign(document.createElement('img'),{src,alt});
const tag=(k,t,cl='')=>{const x=document.createElement(k);if(t!==undefined)x.textContent=t;if(cl)x.className=cl;return x;};
let storeAvailable=true,loadedSave=null,protectedSave=false,staleSave=false,saveLease='pending';
const mayPlay=()=>saveLease==='writer'||saveLease==='fallback';

function restore(){
 try{
  loadedSave=localStorage.getItem(key);staleSave=false;
  const parsed=inspectSave(loadedSave);protectedSave=parsed.kind==='invalid';
  if(parsed.kind!=='ready')return initial();
  const s=parsed.value;
  return {...initial(),...s,hold:readHold(s.hold),den:readDen(s.den,Date.now()),workshop:readWorkshop(s.workshop),stake:normalize(s.stake),balance:normalize(s.balance),honey:pips(s.honey),fed:pips(s.fed),lodge:Array.isArray(s.lodge)?s.lodge.filter(x=>Object.hasOwn(KEEPSAKES,x)):[],honeyPrompt:s.honeyPrompt===true&&positive(s.honey??0),offer:reconcileOffer(s.offer,{prompt:s.honeyPrompt===true,mindAnswer:s.mind?.lastOffer,hasHoney:positive(s.honey??0)}),mind:readMind(s.mind,Date.now()),honeyPips:pips(s.honeyPips),paidStreak:winRun(s.paidStreak),cheated:s.cheated===true};
 }catch{storeAvailable=false;return initial();}
}
let state=restore(),busy=false,demo=null,scene='ready',activeTrace=null,finishOverlay=null,bonusTask=null;
let lastAction=Date.now(), busyOwner=0, traceRaf=0;
const button=newButton();
let idleRounds=0,visitOpen=false,resultToReplay=state.last?.kind==='paid'?state.last:null;
state.mind??=makeMind(Date.now());state.den??=readDen();state.workshop??=readWorkshop();
if(state.honey&&state.honeyPrompt&&!state.mind.seen){state.mind.waiting=true;state.mind.lastOffer='pending';state.mind.goal='honey';}
let sandbox=null,forced=null,lastAsk=0,sleepUntil=0,denIdleFrom=Date.now(),lastTap=null;
let conversation=startConversation();
function offerAction(event){
 const before=readOffer(state.offer,state.honeyPrompt),after=advanceOffer(before,event);state.offer=after;
 return after;
}
function promptEarned(){
 const offer=offerAction('earn');state.honeyPrompt=true;if(offer.kind!=='later')lastAsk=Date.now();
}
function syncHoneyPrompt(now=Date.now()){
 const prompts=$('#cub-prompts');if(!prompts)return false;
 const offer=readOffer(state.offer,state.honeyPrompt);
 const visible=honeyWindow({offerKind:offer.kind,hasHoney:state.honeyPrompt&&positive(state.honey),
  phase:busy||state.pending||state.pendingFree||state.bonus||holdPending(state.hold)?'resolving':'ready',
  propActive:actor.busy(),locked:!!demo||document.hidden||$('#modal').open||!canVisit()||takeoverOn()||creekActive(state.den)||sleepUntil>now,now,conversation});
 prompts.hidden=!visible;
 if(visible&&offer.kind==='pending'&&!offer.asked){offerAction('ask');save();}
 return visible;
}
const actor=stage({image:$('#button-art'),stage:$('#cub-stage'),cloud:$('#vapor-cloud'),bear,reduced});
function see(kind,details={},write=true){
 const deferred=state.offer?.kind==='later'&&['paid','clover','bonusEnd'].includes(kind);
 const waits=state.mind.waitStep;
 state.mind=notice(state.mind,kind,{...details,honey:state.honey},Date.now());
 if(deferred){state.mind.waiting=true;state.mind.lastOffer='later';state.mind.waitStep=waits;state.mind.goal='honey';}
 goalBar();
 if(write)save();
}
function goalBar(){$('#cub-goal').textContent=GOALS[state.mind.goal];}
function noteBeat(kind,key,line){if(!demo)state.buttonBeats=addBeat(state.buttonBeats,kind,key,line,Date.now());}
function say(key,mood='idle',fallback,pose,kind='manual'){
 const legacy=sceneLine(key,state.mind);
 const line=spokenGroup(key,state.mind,[legacy,fallback])||legacy||fallback||'';
 mascot(line,mood,pose??stageFor[key]??'idle',kind,key);
}
function cabinetNote(kind,key,data={}){
 if(!canVisit()||demo)return;
 cancelPose();idle();see(kind,data);say(key);
}
function prop(key,{fromShelf=false}={}){
 if(takeoverOn()||!Object.hasOwn(PROPS,key)||!canVisit()||demo)return;
 if(key==='water'&&state.den.bottle==='tipped'){
  state.den=nudge(state.den,'water');see('shelf',{detail:'Stood up the tipped water bottle.'});
  denSay('upright');denStatus('The bottle is upright and ready to drink from.');renderDen();if(fromShelf)return;
 }
 cancelPose();sleepUntil=0;idle();
 if(key==='bedding'){
  if(state.den.fold==='damp'){denSay('damp');denStatus('Button won’t nap on the damp corner. Tap the blanket to hang it.');return;}
  say('fetch','play');actor.play('bedding',()=>{
   state.den=nestBlanket(state.den);renderDen();
   see('bedding',{detail:'Carried back a blanket and pillow.'});
   say('covers','doze');sleepUntil=Date.now()+26000;idle();
  });return;
 }
 const line={water:'water',milk:'milk',meat:'meat',puff:'vapeTake'}[key];
 see(key,{detail:PROPS[key]});denSay(line,'idle',key==='puff'&&!fromShelf?'vape':undefined);
 actor.play(key,()=>{
  actor.pose('idle');
  if(key==='water'){
   state.den=finishDrink(state.den);save();renderDen();
   if(state.den.bottle==='tipped'){
    denStatus('The bottle rolled onto its side. Tap it to stand it back up.');
    if(state.den.fold==='damp'){denSay('damp');denStatus('The bottle tipped into the blanket. Tap the blanket to hang it.');}
   }
  }
  if(key==='puff')denSay('vapeDown');
  idle();
 });
}
const denNodes=new Map();
let denChoices=null,featuredCreek=creekActive(state.den),foregroundDen=0,lastDenTick=performance.now(),lastDenCheckpoint=0;
const takeoverOn=()=>$('#cub-stage').dataset.denTakeover==='active';
function denStatus(line){$('#den-status').textContent=line;}
function cornerLine(key,kind='prop'){const line=pickWords(DRY_CORNER_LINES[key]??[],state.mind.spoken);if(line)mascot(line,'idle',undefined,kind,'dryCorner:'+key);}
function denSay(key,pose='idle',voiceKey){
 const additions={vapeTake:'shelfVape',vapeDown:'vapeAfter',water:'sip',milk:'milk',meat:'meat'};
 const existing=pickWords(DEN_LIFE[key]??[],state.mind.spoken??[]);
 const line=spokenGroup(voiceKey??additions[key],state.mind,[existing])||existing;
 if(line)mascot(line,'idle',pose,key==='vapeDown'?'followup':'prop',key);
}
function drawDenChoices(d,locked){
 const activity=creekActive(d)?d.creek.phase:d.seat;
 if(denChoices.dataset.activity===String(activity)){
  for(const b of denChoices.querySelectorAll('button'))b.disabled=locked||takeoverOn();
  denChoices.hidden=!activity||takeoverOn();return;
 }
 denChoices.dataset.activity=String(activity);denChoices.replaceChildren();denChoices.hidden=!activity||takeoverOn();
 const picks=activity==='ask'?[['Turn it for her','show'],['Keep it with Button','wait'],['Let her turn it','touch'],['Hide it behind the bedding','hide']]
 :activity==='tug'?[['Separate them','separate'],['Move the stone','move'],['Let go on their own','back']]
 :activity==='hidden'?[['Tell her where it is','admit'],['Leave it hidden','leaveHidden']]
 :activity?[['Sit closer','close'],['Move aside','aside'],['Get up','leave']]:[];
 for(const [name,choice] of picks){
  const c=tag('button',name);c.type='button';c.disabled=locked||takeoverOn();
  c.onclick=()=>creekActive(d)?answerCreek(choice):chooseSeat(choice==='leave'?null:choice);
  denChoices.append(c);
 }
}
function beginCreek(practice=false){
 if(takeoverOn()||!canVisit()||demo||state.bonus||creekActive(state.den))return;
 const next=introduceCreek(state.den,practice);if(next===state.den)return;
 state.den=next;featuredCreek=true;
 const hidden=next.creek.phase==='hidden';
 see('guest',{detail:hidden?'The creek cub returned and looked where the stone used to be.':'The creek cub asked to turn the striped stone.'});
 denSay(hidden?'hideStone':'ask','wary');
 denStatus(hidden?'She’s checking the old spot. Button knows it’s behind the bedding.':'She wants to see the stripe on Button’s stone.');renderDen();
}
function answerCreek(choice){
 if(takeoverOn()||!canVisit()||demo)return;
 const prior=state.den,next=creekChoice(prior,choice,Date.now());if(next===prior)return;
 showCreekResult(next);
}
function showCreekResult(next){
 state.den=next;idle();denIdleFrom=Date.now();
 if(next.creek?.phase==='hidden'){
  see('guest',{detail:'Button slipped the stone behind his bedding before the creek cub could turn it.'});
  denSay('hideStone','wary');actor.play('peek-root');
  denStatus('She looks where the stone was. It’s behind Button’s bedding.');
 }else if(next.creek?.phase==='tug'){
  see('guest',{detail:'Both cubs pawed at the same stone.'});denSay('tug','wary');
  denStatus('They both reached at once. Nobody is hurt.');
 }else{
  const k=next.creekMemory;
  see('guest',{detail:{
   show:'Button turned the stone so the creek cub could see its stripe.',
   wait:'The creek cub kept her paws back and waited.',
   share:'The creek cub turned the stone and put it right back.',
   separate:'They let go. Button kept the stone by the nest.',
   move:'The arguing stopped when the stone went to the shelf.',
   back:'They stepped away, leaving the stone on the floor.',
   admit:'Button admitted it was behind his bedding, brought it out and showed her the stripe.',
   leaveHidden:'The creek cub left without seeing the stone. Button kept it behind his bedding.'
  }[k]});
  const info={show:'Button shows her the stripe himself.',wait:'She stays beside him without touching the stone.',
   share:'She turns it once and puts it back.',separate:'You separate them. Button takes the stone by his pillow.',
   move:'The stone sits safely on the shelf.',back:'They back away in opposite directions. The stone stays on the floor.',
   admit:'Button tells her where he put it, then brings it out and shows her.',
   leaveHidden:'She heads back toward the creek without seeing the stone.'};
  denSay(k,['separate','back','leaveHidden'].includes(k)?'wary':'idle');denStatus(info[k]);
 }
 renderDen();
}
function setupDen(){
 const layer=$('#den-objects');
 denChoices=tag('div',undefined,'den-choices');denChoices.id='den-choices';denChoices.hidden=true;
 denChoices.setAttribute('aria-label','Current den interaction');$('#den-status').before(denChoices);
 document.addEventListener('visibilitychange',()=>{lastDenTick=performance.now();if(document.hidden&&(state.den.featureCooldown||state.den.dryLeft))save();});
 for(const [id,meta] of Object.entries(ITEMS)){
  const b=tag('button',undefined,'den-item');b.type='button';b.dataset.item=id;
  b.append(image(art('den/'+meta.art)),tag('span',meta.name,'item-tip'));
  b.title=meta.name;b.setAttribute('aria-label',meta.name);
  b.onclick=()=>denItem(id);layer.append(b);denNodes.set(id,b);
 }
 $('#creek-path').onclick=()=>visitGuest(true);
 $('#sit-den').onclick=sitInDen;
 $('#arrange-den').onclick=arrangeDen;
 $('#den-guest').onclick=()=>visitGuest(true);
 $('#send-guest').onclick=leaveGuest;
}
function renderDen(){
 const d=state.den,locked=!canVisit()||!!demo||takeoverOn();
 $('#cub-stage').dataset.layout=d.layout===3?'three':'loose';
 $('#cub-stage').dataset.guest=d.guest??'none';
 $('#cub-stage').dataset.seat=d.seat??'none';
 $('#cub-stage').dataset.creekScene=d.creek?.phase??'none';
 for(const [id,node] of denNodes){
  node.hidden=id==='stone'&&(!d.stone||d.stone==='behindBedding');
  const location=placeItems(d,id);
  node.dataset.place=location??'shelf';node.disabled=locked||creekActive(d)&&id==='stone';
  node.dataset.condition=id==='blanket'?(location==='drying'&&d.fold==='good'?'dryReady':d.fold):id==='stone'&&d.stoneTurn?'turned':'';
  const where={mat:'On the den floor',nest:'At the nest',rolled:'Rolled by the root',drying:d.fold==='good'?'Dry on the ledge':'Hanging to dry',tipped:'Tipped over',shelf:'On the shelf'};
  const condition=id==='blanket'&&d.fold!=='good'?(d.fold==='wrong'?'; corner tucked under':'; damp'):'';
  const label=(where[location]??where.shelf)+': '+ITEMS[id].name+condition;
  node.setAttribute('aria-label',label);node.title=label;
 }
 $('#creek-path').disabled=locked;$('#sit-den').disabled=locked;$('#arrange-den').disabled=locked;
 $('#den-guest').hidden=!d.guest;$('#send-guest').hidden=!d.guest||creekActive(d);$('#send-guest').disabled=locked;
 drawDenChoices(d,locked);
 if(d.guest){
  const host=$('#den-guest'),im=$('#den-guest-art'),name=GUESTS[d.guest];
  if(host.dataset.visitor!==d.guest){host.dataset.visitor=d.guest;im.src=art('den/guest-'+d.guest);}
  host.setAttribute('aria-label',name);host.disabled=locked;
 }else delete $('#den-guest').dataset.visitor;
}
function denItem(id){
 if(takeoverOn()||!canVisit()||demo||!Object.hasOwn(ITEMS,id)||creekActive(state.den)&&id==='stone')return;
 const d=state.den;cancelPose();idle();denIdleFrom=Date.now();
 if(id==='honey'){
  if(!positive(state.honey)){see('shelf',{detail:'Looked in the empty honey jar.'});react('empty','sniff');denStatus('The honey jar is empty.');return;}
  if(state.bonus){denStatus('The jar stays on the shelf until the bonus finishes.');react('saved','tentative');return;}
  if(compare(state.honey,1)===0)feed(1);else feedingMenu();
  return;
 }
 if(['water','meat','milk','puff'].includes(id)){
  if(id==='puff')see('shelf',{detail:'Picked out his red vape from the shelf.'});
  denStatus(id==='puff'?'Button takes the red vape off his shelf.':'Button reaches over for '+ITEMS[id].name.toLowerCase()+'.');
  prop(id,{fromShelf:true});return;
 }
 if(id==='blanket'&&d.fold!=='damp'&&(sleepUntil>Date.now()||actor.current()==='bed')){
  see('shelf',{detail:'He held on to his blanket corner.'});say('bedGuard','doze',undefined,'bed');denStatus('Button keeps a paw on his blanket.');return;
 }
 const after=nudge(d,id);
 if(after===d){if(id==='blanket'&&d.dryLeft>0&&!creekActive(d)){cornerLine('wait');denStatus('The corner is still wet. It dries while you play.');}return;}
 state.den=after;
 if(id==='blanket'&&d.stone==='behindBedding'&&after.stone==='nest'){
  see('shelf',{detail:'Lifted the bedding corner and found the same striped stone.'});
  denSay('findHidden');denStatus('The striped stone is still beside his bedding.');renderDen();return;
 }
 const target=placeItems(after,id);
 const where={shelf:'the shelf',nest:'his dry nest',mat:'the den floor',drying:'the drying ledge',rolled:'the root'};
 see(id==='cone'&&target==='mat'?'toy':'shelf',{detail:ITEMS[id].name+' at '+where[target]+'.'});
 renderDen();
 if(id==='cone'&&target==='mat'){
  remember('toy');say('coneDown','play',undefined,'playtoy');
  playDenCone();
 }else if(id==='blanket'){
  if(after.blanket==='drying'){denSay('drying','wary');denStatus('The blanket is hanging to dry. Tap it to set it down.');}
  else if(after.fold==='wrong'){denSay('foldWrong','wary');denStatus('His favorite corner is tucked under. Tap it to fix the fold.');}
  else if(d.fold==='wrong'){denSay('foldRight','drowse');denStatus('The good corner is sticking out now.');}
  else if(target==='shelf'){say('bedUp');denStatus('The blanket is back on the shelf.');}
  else {if(d.blanket==='drying')cornerLine('back');else say('bedSet','doze');denStatus('The blanket is back at his dry nook.');}
 }else if(id==='stone'&&target==='nest'){denSay('stoneNest','wary');denStatus('The striped stone rests beside his blanket.');}
 else{
  denStatus(ITEMS[id].name+' is on '+where[target]+'.');
  say(id==='cone'?'coneUp':target==='mat'?'stoneDown':'stoneUp');
 }
}
function playDenCone(){
 state.den={...state.den,cone:'mat',layout:0};save();renderDen();
 actor.play('toy',()=>{state.den=finishRoll(state.den);actor.pose('idle');save();renderDen();denStatus('The pinecone rolled over by the root.');});
}
function chooseSeat(choice){
 if(takeoverOn()||!canVisit()||demo||creekActive(state.den))return;
 const sleepy=sleepUntil>Date.now()||actor.current()==='bed';
 if(choice!=='close'||!sleepy)cancelPose();
 idle();denIdleFrom=Date.now();state.den=sitPlace(state.den,choice);
 see('sit',{detail:choice==='close'?'Sat close without covering his blanket corner.':choice==='aside'?'Moved aside so Button could see the reels.':choice==='by'?'Sat on the dry floor with Button. No spin.':'Got up and left the dry spot.'});
 if(choice){
  denSay({by:'seatNear',close:'seatClose',aside:'seatAside'}[choice],sleepy?'bed':'drowse');
  actor.play(sleepy?'curl-listening':'lean-close');
 }
 denStatus(choice==='close'?'Close enough to lean against Button. The blanket corner is clear.':choice==='aside'?'You shifted out of Button’s view of the reels.':choice==='by'?'You’re sitting on the dry side.':'Button kept his spot.');renderDen();
}
function sitInDen(){chooseSeat(state.den.seat??'by');}
function arrangeDen(){
 if(takeoverOn()||!canVisit()||demo||creekActive(state.den))return;
 cancelPose();idle();denIdleFrom=Date.now();
 if(state.den.stone==='behindBedding'){denSay('recallHidden');denStatus('Check behind Button’s bedding for his stone.');return;}
 if(!state.den.stone){say('lineNo');denStatus('He wants a flat stone. Look by the creek.');return;}
 const next=lineThree(state.den);state.den=next;
 see('arrange',{detail:'Lined up his pinecone, the flat rock and his bottle.'});
 say('lineThree','play',undefined,'point');
 actor.play('hold-close',()=>actor.pose('idle'));
 denStatus('Pinecone, stone, bottle. A row of exactly three.');renderDen();
}
function visitGuest(manual,elapsed=foregroundDen){
 if(takeoverOn()||!canVisit()||demo||creekActive(state.den))return;
 const d=state.den,now=Date.now();cancelPose();idle();denIdleFrom=now;
 if(d.guest&&d.guestUntil>now){
  see('guest',{detail:'Looked at '+GUESTS[d.guest].toLowerCase()+'.'});
  say(d.guest==='cub'?'cubVisit':'adultVisit','idle');
  denStatus(d.guest==='cub'?'The cub waits beside the stone.':'The adult stays near the cave mouth.');
  return;
 }
 state.den=invite(d,now);
 if(state.den.guest==='adult'&&state.den.fold!=='damp')state.den=nestBlanket(state.den);
 const guest=state.den.guest,returned=guest==='cub'&&!!d.stone;
 see('guest',{detail:guest==='cub'?(returned?'The creek cub returned to see the stone.':'The creek cub brought a flat striped stone.'):'The adult stayed at the mouth of the den; Button moved his bedding inward.'});
 if(!manual&&shouldOfferCreek(state.den,{elapsed,featured:featuredCreek})){beginCreek();return;}
 if(returned&&d.stone==='behindBedding')denSay('recallHidden','wary');
 else if(returned&&d.creekMemory)denSay(['separate','back','move'].includes(d.creekMemory)?'recallTug':'recallSoft','wary');
 else if(returned)say('cubReturn','idle','You can look at the stripe. I still got it.','wary','special');
 else say(guest==='cub'?'cubArrive':'adultArrive','idle');
 actor.play(guest==='cub'?'cautious-tilt':'peek-root');
 denStatus(guest==='cub'?(returned?'The creek cub has come back to see the stripe.':'The creek cub brought a flat stone.'):'A grown bear has stopped by the entrance.');
 renderDen();
}
function leaveGuest(){
 if(takeoverOn()||!canVisit()||demo||!state.den.guest||creekActive(state.den))return;
 cancelPose();idle();denIdleFrom=Date.now();state.den={...state.den,guest:null};
 see('guest',{detail:'The visitor stepped back out to the creek.'});say('guestGone');denStatus('The visitor went back to the creek.');renderDen();
}
function tickDen(now,elapsed=0,visitElapsed=foregroundDen){
 if(takeoverOn())return true;
 const d=state.den;
 if(creekActive(d)){
  const next=advanceCreek(d,elapsed,now);
  if(next!==d){if(creekActive(next)){state.den=next;save();}else showCreekResult(next);}
  return true;
 }
 if(d.guest&&d.guestUntil<=now){
  state.den={...d,guest:null};see('guest',{detail:'The visitor went back to the creek.'});
  say('guestGone');denStatus('The visitor went back to the creek.');renderDen();idle();return true;
 }
 if(visitorDue(d,denIdleFrom,now)){visitGuest(false,visitElapsed);return true;}
 return false;
}
const canVisit=()=>mayPlay()&&!busy&&!takeover?.occupying()&&(!state.bonus||state.bonus.paused);
function remember(id){
 if(demo)return;
 const old=state.lodge??[],next=addKeepsake(old,id);
 if(old!==next){state.lodge=next;save();}
}
function cancelPose(){const held=actor.current();actor.stop();if(['water','milk','meat','vapor','carry','toyroll'].includes(held))actor.pose('idle');}
function tapButton(){
 if(!canVisit())return;
 const p=actor.current(),heldPose=actor.busy()&&['water','milk','meat','vapor','carry','lickpaw','clearpaw'].includes(p);
 const answer=tapResponse(lastTap,Date.now(),heldPose);lastTap=answer.next;
 if(answer.key===''){if(!heldPose)actor.blink();return;}
 if(heldPose){const key=p==='vapor'?'vapeHeld':answer.key;const text=spokenGroup(key,state.mind);if(text)caption(text,'tap',key);return;}
 if(answer.key){see('tap',{detail:'Tapped Button again.'});say(answer.key,'idle',undefined,undefined,'tap');return;}cancelPose();idle();denIdleFrom=Date.now();remember('tap');
 if(p==='playhide'||p==='playpeek'){see('tap',{detail:'Found Button in peekaboo.'});say('found','play');return;}
 if(p==='bed'||sleepUntil>Date.now()){
  sleepUntil=0;see('awake',{detail:'Woke Button by tapping him.'});say('wake','play');actor.play('tap');return;
 }
 see('tap',{detail:'Tapped Button.'});
 if(state.mind.mood<-13||p==='loss'){react('tapMad','loss');return;}
 const k=state.mind.lastOffer==='fed'&&compare(state.fed,3)>=0?'tapFull':state.honey&&state.mind.waiting?'tapHoney':'tap';
 say(k,'play',undefined,undefined,'tap');actor.play('tap');
}
function react(kind,mood='idle',first,source='manual'){
 const r=button.take(kind),lines=MOMENTS[kind].lines;
 const i=lines.indexOf(r.text);
 mascot(first??pickWords([...lines.slice(i),...lines.slice(0,i)],state.mind.spoken??[]),mood,r.pose,source,kind);
}
function setVisit(open){
 visitOpen=open;$('#cub-visit').hidden=!open;$('#visit').setAttribute('aria-expanded',String(open));
 $('#visit').textContent=open?'Done visiting':'Visit Button';
}
function interactCub(action){
 if(!canVisit())return;
 cancelPose();idle();
 if(action==='greet'){
  see('visit',{detail:'Came to sit with Button.'});
  say(state.mind.lastOffer==='refuse'?'backNo':state.mind.lastOffer==='later'?'backLater':'hello');
 }
 else if(action==='pat'){
  see('pat',{detail:'Rubbed Button’s belly.'});say(state.mind.mood<-13?'tap':'pat','pat');actor.play('tap');
 }
 else if(action==='hand')react(state.honey?'saved':'empty',state.honey?'tentative':'sniff');
 else if(action==='peek'){
  remember('peek');see('hide',{detail:'Played peekaboo.'});say('hide','play');actor.play('peek',()=>say('found','play'));
 }
 else if(action==='toy'){
  remember('toy');see('toy',{detail:'Rolled a pinecone.'});say('toy','play');playDenCone();
 }
 else if(action==='tuck'){remember('tuck');prop('bedding');}
 else if((action==='later'||action==='refuse')&&state.honey&&!demo&&!$('#cub-prompts').hidden){
  offerAction(action);state.honeyPrompt=action==='later';lastAsk=Date.now();see(action,{detail:action==='later'?'Asked Button to wait.':'Refused Button’s honey.'});render();
  say(action,action==='refuse'?'loss':'tuck',undefined,action==='refuse'?'loss':'drowse','answer');
  actor.play(action==='refuse'?'turn-listening':'impatient-paw');
 }
}
function hideReplay(){resultToReplay=null;$('#replay-result').hidden=true;}
function showReplay(r){
 resultToReplay=r?.pattern||r?.grand||r?.meter?r:null;
 $('#replay-result').hidden=!resultToReplay;
 $('#replay-result').textContent=resultToReplay?.pattern?'Replay shape':'Show payout';
}
async function replayResult(){
 if(!resultToReplay||busy||state.bonus||demo)return;
 const r=resultToReplay;
 cancelPose();busy=true;render();
 try{
  clearTrace();drawBoard(r.board);
  if(r.pattern)trace(r.pattern);
  if(r.pattern?.id==='vertical')await climb(r.pattern,true);
  const patterned=r.pattern?SYMBOLS[r.pattern.symbol].name+' · '+r.pattern.mult+'× · '+format(r.pay)+' returned':'No matching shape';
  const machineHelp=r.partExtra?' · '+PARTS[r.part]?.name+' +'+format(r.partExtra):'';
  const honeyHelp=r.honeyExtra?' · Honey Run +'+format(r.honeyExtra):'';
  const extra=(r.grand?' · Grizzly Grand '+format(r.grand):'')+(r.meter?' · '+TIERS[r.tier].name+' '+format(r.meter):'');
  settlement('PAYOUT REVIEW',r.gross,r.stake,patterned+extra+machineHelp+honeyHelp);see('replay',{detail:r.pattern?.name??'Reviewed an award.'});say('replay');
 }finally{busy=false;render();}
}

const cells=[],meters=[],stakes=[],dots=[];
let takeover;
function setupTakeover(){
 $('#defense-older').onerror=()=>{$('#defense-older').onerror=null;$('#defense-older').src='./assets/den/guest-cub.webp';};
 takeover=mountTakeover({
  get:()=>state.takeover,put:v=>{
  const old=state.takeover;state.takeover=v;
  if(v.phase==='invite'&&!v.practice)featuredCreek=true;
  if(old?.phase!==v.phase)noteBeat('den',v.phase,v.outcome?'Older cub encounter: '+v.outcome:'Older cub encounter');
  save();
 },draw:render,
  available:()=>mayPlay()&&!busy&&!state.pending&&!state.bonus&&!demo&&!holdPending(state.hold)&&!creekActive(state.den)&&$('#win-shade').hidden,
  isPractice:()=>!!sandbox,
  hasGuest:()=>!!state.den.guest||creekActive(state.den),
  safeMoment:()=>!featuredCreek&&!state.mind.lossRun&&!actor.busy()&&Date.now()-lastAction>3000,
  bareBusy:()=>!mayPlay()||busy||!!state.bonus||!!demo,
  talk:(key,mood,pose)=>{const line=pickWords(DEFENSE_WORDS[key]??[],state.mind.spoken);if(line){noteBeat('voice','den:'+key,line);mascot(line,mood,pose);if(key==='invite')actor.play('plant-paws');if(key==='lost')actor.play('curl-listening');}},
  munch:()=>actor.play('munch',()=>actor.pose('honey')),
  setBoard:drawBoard,restoreBoard:()=>{
   clearTrace();drawBoard(state.board??startBoard);mode('THE REELS ARE READY');
   if(state.last)settlement('LAST SPIN',state.last.gross,state.last.stake);
   else settlement('AT THE TABLE',null,0,'Back at the regular reels.');
  },
  roll:async board=>{void sfx.unlock();sfx.play('start');await roll(board,false,'none',true);},
  result:(s,pattern)=>{
   mode('DEFEND THE DEN');
   if(s.phase==='rescue'&&pattern){trace(pattern);sfx.play('win');settlement('HEALING HONEY',null,0,'A paying shape. One portion for Button.');}
   else if(s.phase==='won')settlement('DEN SAFE',null,0,'Button got the honey. Cabinet unchanged.');
   else {sfx.play('loss');settlement(s.phase==='lost'?'DEN LOST':'NO HEALING HONEY',null,0,s.phase==='lost'?'The older cub took the warm spot.':'No paying shape on this free defense spin.');}
  }
 });
}

const startBoard=[0,5,11,2,8,6,1,7,9,3,4,10,13,12,0];
function save(){
 if(demo||sandbox||saveLease!=='writer')return;
 try{
  const verdict=writeGuard({loaded:loadedSave,current:localStorage.getItem(key),protectedSave});
  if(verdict==='protected')return;
  if(verdict==='newer'){staleSave=true;$('#save-warning').hidden=false;$('#save-warning').textContent='A different tab saved progress. Reload this page before continuing so it does not overwrite that save.';return;}
  const prepared=JSON.stringify(state);localStorage.setItem(key,prepared);loadedSave=prepared;
 }
 catch{storeAvailable=false;const warn=$('#save-warning');if(warn){warn.hidden=false;warn.textContent='Saving is blocked here. This session will not persist.';}}
}
function history(entry){state.history.unshift(entry);state.history=state.history.slice(0,30);}
function idle(){lastAction=Date.now();}
function setup(){
 setupDen();setupTakeover();
 for(let i=0;i<15;i++){
  const box=tag('div',undefined,'cell'),pic=image(art('paw'));pic.fetchPriority='high';box.append(pic);$('#reels').append(box);cells.push(box);
 }
 TIERS.forEach((t,i)=>{
  const m=tag('div',undefined,'meter');m.style.setProperty('--tint',['#49303f','#4a3136','#59383a','#6f442f'][i]);m.append(image(art(['brc','blc','poc','pac'][i])));m.append(tag('small',t.name));const n=tag('strong');m.append(n);$('#meters').append(m);meters.push({m,n});
 });
 for(let i=0;i<7;i++){const x=image(art('paw'));$('#paws').append(x);dots.push(x);}
 STAKES.forEach(v=>{
  const b=tag('button');b.type='button';b.setAttribute('aria-label',v+' Bear Bucks stake');b.append(image(art('pot')),tag('span',String(v)));
  b.onclick=()=>{selectStake(v);};
  $('#stakes').append(b);stakes.push(b);
 });
 for(let i=0;i<GAUGE_PIPS;i++)$('#run-pips').append(tag('i'));
 setTimeout(()=>{for(const k of STAGE_POSES){const sprite=image(bear(k));sprite.fetchPriority='low';}},1900);
 $('#sound-toggle').onclick=flipSound;soundControls();
 $('#spin').onclick=()=>void spin();
 $('#lever').onclick=()=>void spin();
 for(const b of document.querySelectorAll('[data-brake]'))b.onclick=()=>activeBrakes?.early(Number(b.dataset.brake));
 $('#charged-spin').onclick=()=>void spin(true);$('#cabinet-latch').onclick=workshopMenu;
 $('#feed').onclick=()=>feed(1);$('#feed-more').onclick=feedingMenu;$('#touch-button').onclick=tapButton;$('#cub-album').onclick=album;$('#bear-guide').onclick=bearGuide;
 $('#cub-memory').onclick=memoryPanel;$('#prop-menu').onclick=propMenu;
 $('#give-water').onclick=()=>prop('water');$('#give-meat').onclick=()=>prop('meat');
 $('#dev-menu').onclick=devMenu;$('#leave-sandbox').onclick=leaveSandbox;
 $('#quick-refill').onclick=refillBalance;$('#choose-affordable').onclick=pickAffordable;
 $('#puzzle').onclick=()=>puzzleMenu(0);
 $('#hold-ticket').onclick=holdTicketMenu;
 $('#visit').onclick=()=>{setVisit(!visitOpen);if(visitOpen)interactCub('greet');};
 for(const b of document.querySelectorAll('[data-cub]'))b.onclick=()=>interactCub(b.dataset.cub);
 $('#replay-result').onclick=()=>void replayResult();
 $('#bonus-stop').onclick=toggleBonus;$('#overlay-stop').onclick=toggleBonus;
 $('#demo').onclick=demoMenu;$('#custom-stake').onclick=customStakeMenu;$('#exact-totals').onclick=exactTotals;
 $('#help').onclick=paytable;$('#journal').onclick=log;$('#settings').onclick=settings;$('#math').onclick=mathSheet;
 $('#close-dialog').onclick=()=>$('#modal').close();
 $('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
 $('#modal').addEventListener('close',()=>{idle();scheduleBonus();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleBonus();});
 document.addEventListener('keydown',e=>{if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyS'||e.code==='Space'&&!e.target.closest('button'))&&!e.target.closest('input,select,textarea,[contenteditable],dialog')&&!$('#modal').open&&!finishOverlay){e.preventDefault();void spin();}});
 new ResizeObserver(()=>{if(activeTrace)trace(activeTrace,false);}).observe($('.grid-frame'));
 window.addEventListener('storage',e=>{if(e.key===key&&!busy&&!takeover?.inFlight()&&!demo&&!sandbox){state=restore();state.mind??=makeMind(Date.now());state.den??=readDen();state.workshop??=readWorkshop();if(mayPlay())recoverHold();drawBoard(state.board??startBoard);render();}});
 setInterval(()=>{
  if(!busy&&!document.hidden&&!$('#modal').open&&Date.now()-lastAction>3000)actor.blink();
 },5700);
 setInterval(()=>{
  const tick=performance.now();
  const elapsed=Math.min(tick-lastDenTick,1800);
  if(!document.hidden&&!demo&&!sandbox&&mayPlay()){
   foregroundDen+=elapsed;
   const before=state.den;
   const next=advanceDryCorner(advanceCreekCooldown(before,elapsed),elapsed);
   if(next!==before){
    state.den=next;
    const dryChanged=next.dryLeft!==before.dryLeft;
    if(dryChanged||!next.featureCooldown||foregroundDen-lastDenCheckpoint>=10000){lastDenCheckpoint=foregroundDen;save();}
    if(dryChanged&&!next.dryLeft){renderDen();if(!busy&&!actor.busy()&&!takeoverOn()&&!creekActive(next)&&!$('#modal').open){cornerLine('ready','ambient');denStatus('The dry corner is ready. Tap the blanket to bring it back.');}}
   }
  }
  lastDenTick=tick;
  if(!mayPlay()||takeover?.tick())return;
  const askReady=syncHoneyPrompt();
  if(document.hidden||busy||state.bonus||demo||$('#modal').open||actor.busy())return;
  const now=Date.now();
  if(sleepUntil>now)return;
  if(sleepUntil){sleepUntil=0;see('idle');say('wake');idle();return;}
  if((creekActive(state.den)||takeoverOn())&&tickDen(now,elapsed))return;
  if(askReady&&state.mind.waitStep<1&&now-lastAction>=9000&&now-lastAsk>=14500){
   lastAsk=now;see('wait',{detail:'Asked about a saved honey drop.'});say(state.offer?.kind==='later'?'waitAgain':'waitFirst','tentative',undefined,undefined,'ask');idle();return;
  }
  if(tickDen(now))return;
  if(now-lastAction<16000)return;
  see('idle');idle();
  const want=behavior(state.mind);
  if(want==='toy'){see('toy',{detail:'Picked up his pinecone on his own.'});say('bored','play');playDenCone();}
  else if(want)prop(want);
  else if(state.mind.goal!=='honey'&&++idleRounds%2===0)say('watching');
 },1100);
}
function setSymbol(i,x){
 const s=SYMBOLS[x]??SYMBOLS[0], b=cells[i], img=b.firstElementChild;
 if(b.dataset.symbol!==s.id){img.src=art(s.id);img.alt=s.name;b.dataset.symbol=s.id;b.dataset.type=s.type;b.dataset.plate=({br:'brown',brc:'brown',po:'polar',poc:'polar',bl:'black',blc:'black',pa:'panda',pac:'panda',comb:'honey',pot:'honey',paw:'honey',wild:'black',clover:'panda',supercomb:'honey',supersalmon:'forest'})[s.id]??'forest';b.title=s.name;}
}
function drawBoard(board){board.forEach((s,i)=>setSymbol(i,s));}
function render(){
 renderDen();
 const saveWarning=$('#save-warning');saveWarning.hidden=!(protectedSave||staleSave||!storeAvailable||saveLease==='fallback'||!mayPlay());
 if(!saveWarning.hidden)saveWarning.textContent=saveLease==='read-only'?'Another Gilded Grizzly tab is playing. This tab is read-only. Close the other tab, then reload here to play.':saveLease==='pending'?'Opening the cabinet…':protectedSave?'This browser has an unreadable save. The cabinet is in unsaved play and will not replace it. See Settings.':staleSave?'A different tab saved progress. Reload this page before continuing.':saveLease==='fallback'?'This browser cannot reserve the save safely. Play is available, but this session will not be saved.':'Saving is blocked here. This session will not persist.';
 $('#balance').textContent=format(state.balance);$('#balance').title=exact(state.balance)+' Bear Bucks';
 $('#current-stake').textContent=format(state.stake);$('#current-stake').title=exact(state.stake)+' stake';
 $('#custom-stake').disabled=busy||!!state.bonus||!!demo;
 const chamber=charged(state.workshop);
 $('#charge-ready').toggleAttribute('data-ready',chamber);
 $('#charge-ready').textContent=chamber?'CHARGED':'PRESSURE '+format(state.workshop.pressure)+' / '+PRESSURE;
 const custom=!STAKES.includes(state.stake);
 $('#custom-stake').textContent=custom?'Custom · '+format(state.stake):'Custom stake';
 $('#custom-stake').setAttribute('aria-pressed',String(custom));
 $('#spin').disabled=busy||!!state.pending||!!state.pendingFree||!!state.bonus||!!demo||compare(state.balance,state.stake)<0;
 $('#lever').disabled=$('#spin').disabled;
 const plansReady=state.workshop.notice?.length>0;
 $('#cabinet-latch').classList.toggle('plans-ready',plansReady);
 $('#cabinet-latch').setAttribute('aria-label',plansReady?'Open the brass cabinet latch · new blueprint':'Open the brass cabinet latch');
 $('#charged-spin').hidden=!charged(state.workshop)||!!demo||!!state.bonus;
 $('#charged-spin').disabled=$('#spin').disabled;
 $('#hold-ticket').hidden=!state.hold?.ticket||!!demo;$('#hold-ticket').disabled=!canOpenHold();
 $('#cabinet-latch').disabled=busy||!!demo;
 $('#feed').disabled=busy||!!state.bonus||!!demo||!state.honey;
 $('#feed-more').disabled=busy||!!state.bonus||!!demo||compare(state.honey,2)<0;
 const boost=multiplier(state.honeyPips);
 $('#honey-mult').textContent=format(boost)+'×';$('#honey-mult').title=exact(boost)+'× exact multiplier';
 $('.honey-rail').classList.toggle('over-pressure',compare(boost,3)>0);
 const run=winRun(state.paidStreak);
 $('#paid-streak').textContent=format(run)+' '+(run===1?'paying spin':'paying spins');
 for(const [i,pip] of Array.from($('#run-pips').children).entries())pip.classList.toggle('lit',compare(i,pips(state.honeyPips))<0);
 $('#visit').disabled=!canVisit();$('#touch-button').disabled=!canVisit();$('#give-water').disabled=!canVisit()||!!demo;$('#give-meat').disabled=!canVisit()||!!demo;
 syncHoneyPrompt();
 $('#replay-result').disabled=busy||!!state.bonus||!!demo;
 for(const b of document.querySelectorAll('[data-cub],#cub-album'))b.disabled=!canVisit();
 stakes.forEach((b,i)=>{b.disabled=busy||!!state.bonus||!!demo;b.setAttribute('aria-pressed',String(STAKES[i]===state.stake));});
 meters.forEach(({n},i)=>{n.textContent=format(jackpotAmount(i,state.stake,state.pools));});
 $('#honey').textContent=format(state.honey)+' '+(state.honey===1?'drop':'drops');
 $('#fed').textContent=format(state.fed)+' '+(state.fed===1?'drop':'drops');
 $('#button-art').style.setProperty('--belly',String(1+Math.min(.09,Math.log1p(state.belly)*.024)));
 goalBar();
 $('#pawtrail').hidden=!state.bonus;
 if(state.bonus){
  $('#remaining').textContent=state.bonus.left+' free '+(state.bonus.left===1?'spin':'spins')+' left';
  $('#bonus-bank').textContent=format(state.bonus.total)+' banked · '+state.bonus.paws+' / 7 paws';
  $('#bonus-stop').textContent=state.bonus.paused?'Resume':'Stop';$('#overlay-stop').textContent=$('#bonus-stop').textContent;
  dots.forEach((d,i)=>{const phase=pawProgress(state.bonus.paws)[i];d.classList.toggle('on',phase==='filled');d.classList.toggle('next-paw',phase==='next');});
  $('#paws').setAttribute('aria-label',state.bonus.paws+' of 7 Pawprints · next extension gives ten free spins');
 }
 $('#demo').disabled=busy||!!state.bonus&&!demo;
 $('#demo').textContent=demo?'Leave practice':'Try a demo';
 $('#sandbox-bar').hidden=!sandbox;$('#leave-sandbox').disabled=busy||takeover?.inFlight()||!!demo;
 const short=compare(state.balance,state.stake)<0;
 $('#spin-recovery').hidden=busy||!!state.bonus||!!demo||!short;
 const lower=affordableLower();
 $('#choose-affordable').hidden=lower==null;
 $('#quick-refill').hidden=compare(state.balance,START)>=0;
 $('#choose-affordable').textContent=lower?'Use '+format(lower)+' stake':'Lower stake';
 $('#spin-hint').textContent=demo?'Practice only':state.bonus?'In Free Spins':short?format(state.balance)+' credits left · need '+format(state.stake):'Space / S';
 takeover?.sync();refreshBrassReceipt();
 if(staleSave||!mayPlay()){
  const controls='#spin,#lever,#charged-spin,#hold-ticket,#cabinet-latch,#feed,#feed-more,#custom-stake,#demo,#puzzle,#bonus-stop,#overlay-stop,#dev-menu,#quick-refill,#choose-affordable,#stakes button,#creek-path,#den-guest';
  for(const el of document.querySelectorAll(controls))el.disabled=true;
 }else {$('#dev-menu').disabled=false;$('#bonus-stop').disabled=state.bonus?.left===0;$('#overlay-stop').disabled=state.bonus?.left===0;}
}
function mode(s){$('#mode').textContent=s;}
function mascot(text,mood,pose,kind='manual',key){
 if(text&&!caption(text,kind,key))return;
 const m=$('#mascot');m.dataset.mood=mood;
 const a=pose??(mood==='loss'?'loss':mood==='point'?'point':mood==='honey'?'honey':mood==='tentative'?'wary':mood==='climb'?'climb':'idle');
 actor.pose(poseFor[a]??a);
}
function caption(text,kind='manual',key){
 if(text&&$('#speech').textContent!==text){
  const choice=speakDecision(conversation,kind,Date.now(),{propActive:actor.busy()});
  if(!choice.accepted)return false;
  conversation=choice.keep;
  if(key)noteBeat(kind==='prop'||kind==='followup'?'prop':'voice',key,text);
  $('#speech').textContent=text;state.mind.spoken=recordWords(state.mind.spoken??[],text);
  state.mind.recent=[...state.mind.recent,text].slice(-4);syncHoneyPrompt();save();return true;
 }
 return false;
}
function refillBalance(){
 if(busy||state.bonus||demo||compare(state.balance,START)>=0)return;
 state.balance=START;cabinetNote('refill','refill',{detail:'Refilled play credits, not honey.'});save();render();
 if($('#modal').open)$('#modal').close();
 if(!$('#spin').disabled)$('#spin').focus({preventScroll:true});
}
function selectStake(v){
 if(takeover?.active()||busy||state.bonus||demo)return;
 sfx.play('select');state.stake=v;
 cabinetNote('stake',compare(v,25)>=0?'highStake':'lowStake',{stake:v,detail:'Selected '+format(v)+' credits.'});
 save();render();
}
function affordableLower(){
 const affordable=whole(state.balance);
 return positive(affordable)?(STAKES.filter(v=>compare(v,affordable)<=0).at(-1)??affordable):null;
}
function pickAffordable(){
 const stake=affordableLower();if(stake==null)return;
 selectStake(stake);if(!$('#spin').disabled)$('#spin').focus({preventScroll:true});
}
function quantityField(parent,{label,id,value,onSubmit,allowZero=false,check}){
 const form=tag('form',undefined,'quantity-form'),lbl=tag('label',label);lbl.htmlFor=id;
 const input=tag('input');input.type='text';input.id=id;input.inputMode='text';input.maxLength=4096;input.value=value===undefined?'':exact(value);input.autocomplete='off';input.placeholder='e.g. 1000000 or 1e24';input.required=true;
 const message=tag('p',undefined,'quantity-error');message.id=id+'-notice';message.setAttribute('aria-live','polite');input.setAttribute('aria-describedby',message.id);
 const submit=tag('button','Apply');submit.type='submit';form.append(lbl,input,submit,message);parent.append(form);
 form.onsubmit=e=>{
  e.preventDefault();const v=inputWhole(input.value,{zero:allowZero});
  if(v===null){message.textContent=allowZero?'Enter a whole number of zero or more.':'Enter a whole number of one or more.';return;}
  const error=check?.(v);
  if(error){message.textContent=error;return;}
  message.textContent='';onSubmit(v);
 };
 return input;
}
function customStakeMenu(){
 const c=open('Set any stake');c.append(tag('p','Enter any whole number up to your balance. Scientific notation like 1e24 works. A higher stake does not make a match more likely.'));
 const finish=v=>{selectStake(v);$('#modal').close();if(!$('#spin').disabled)$('#spin').focus({preventScroll:true});};
 quantityField(c,{label:'Custom stake',id:'custom-stake-input',value:state.stake,onSubmit:finish,check:v=>compare(v,state.balance)>0?'You have '+format(state.balance)+' Bear Bucks. Enter a stake within your balance.':''});
 const max=whole(state.balance);const b=addButton(c,'Max stake · '+format(max),()=>{if(positive(max))finish(max);});b.disabled=!positive(max)||busy||!!state.bonus||!!demo;
}
function exactTotals(){
 const c=open('Exact totals');
 c.append(tag('p','Large numbers on the cabinet are shortened for readability. These totals are shown in full.'));
 const t=table(['Meter','Exact value']);
 const values=[['Balance',state.balance],['Stake',state.stake],['Honey saved',state.honey],['Honey eaten',state.fed],['Honey Run ×',multiplier(state.honeyPips)],['Paying streak',state.paidStreak??0]];
 if(state.last)values.push(['Last return',state.last.gross],['Last net',round(sub(state.last.gross,state.last.stake))]);
 if(state.bonus)values.push(['Free Spins banked',state.bonus.total]);
 for(const [k,v] of values)row(t,[k,exact(v)]);
 c.append(t);
}
function feed(wanted){
 if(takeover?.active()||busy||state.bonus||demo||!state.honey)return;
 const hadVape=actor.current()==='vapor';cancelPose();
 const currentOffer=readOffer(state.offer,state.honeyPrompt),offer=currentOffer.kind==='pending'?currentOffer.lastAnswer:currentOffer.kind;
 const before=multiplier(state.honeyPips);
 const {amount,...newHoney}=serveHoney(state,wanted);
 if(!amount)return;
 sfx.play('feed');Object.assign(state,newHoney);offerAction('feed');state.honeyPrompt=false;sleepUntil=0;
 see('feed',{amount,detail:'Gave Button '+format(amount)+' '+(amount===1?'drop':'drops')+' · '+format(before)+'× to '+format(multiplier(state.honeyPips))+'×.'},false);remember('honey');save();render();
 if(compare(amount,25)>=0)say('bulkOverflow','honey');
 else if(compare(amount,7)>=0)say('bulkCap','honey');
 else if(compare(amount,5)>=0)say('bulkLarge','honey');
 else if(compare(amount,1)>0)say('bulkSmall','honey');
 else if(hadVape)say('vapeHoney','honey');else if(offer==='refuse')say('acceptAfterNo','honey');else if(offer==='later')say('acceptLater','honey');else react('feed','honey');
 actor.play('munch',()=>{if(amount===1)react('feedAfter','idle',undefined,'followup');else actor.pose('honey');});idle();
 if($('#modal').open)$('#modal').close();
 if(!$('#spin').disabled)$('#spin').focus({preventScroll:true});
 else if(compare(state.balance,state.stake)<0)$('#quick-refill').focus({preventScroll:true});
}
function feedingMenu(){
 if(busy||state.bonus||demo||compare(state.honey,2)<0)return;
 const c=open('Serve Button honey');c.append(tag('p',format(state.honey)+' drops saved. Every drop adds 0.25×. There is no multiplier cap. Any amount of credits returned keeps it; a zero-credit paid spin drains it.'));
 const box=tag('div',undefined,'dialog-actions');c.append(box);
 const qty=[2,3,5,20,100].filter(x=>compare(x,state.honey)<0);
 for(const n of [...qty,state.honey]){
  const next=multiplier(add(pips(state.honeyPips),n)),label=n===state.honey?'Serve all '+format(n):'Serve '+n;
  addButton(box,label+' · '+format(next)+'×',()=>feed(n));
 }
 quantityField(c,{label:'Serve a custom number of drops',id:'serve-number',onSubmit:feed,check:v=>compare(v,state.honey)>0?'You don’t have that many drops.':''});
}
let shownReceipt;
function refreshBrassReceipt(){
 const lock=!!(demo||state.pending||state.bonus||takeover?.active());
 const panel=$('#brass-receipt'),r=state.last;
 panel.hidden=lock||r?.kind!=='paid'||!!r?.practiceReceipt;
 if(panel.hidden){panel.open=false;return;}
 if(shownReceipt===r)return;
 shownReceipt=r;panel.open=false;
 const v=brassReceipt(r,{partName:PARTS[r.part]?.name,meterName:TIERS[r.tier]?.name});
 const host=$('#brass-lines');host.replaceChildren();
 if(!v){panel.hidden=true;return;}
 const sheet=tag('dl');
 for(const [k,number] of [...v.entries,['Returned credits',v.gross],['Stake',v.spent],['Net credits',v.net]]){
  sheet.append(tag('dt',k),tag('dd',number));
 }
 host.append(sheet);
 if(positive(v.food))host.append(tag('p',v.food+' Clover honey · not credits'));
 if(v.legacy)host.append(tag('p','Older record: component detail is incomplete.'));
}
function settlement(label,gross,spent,extra=''){
 $('.machine').dataset.honeyPipe=positive(gross??0)?'return':'rest';
 const out=$('#settlement');out.replaceChildren(tag('span',label,'settlement-tag'));
 $('.machine').dataset.result=gross===null?'ready':demo?'preview':compare(gross,spent)>0&&['GRIZZLY GRAND','BONUS TOTAL','BIG PAYOFF'].includes(label)?'award':compare(gross,spent)>0?'win':'quiet';
 if(gross===null){out.append(tag('span',extra));return;}
 const change=round(sub(gross,spent));
 out.append(tag('span','RETURNED '+format(gross)+' · SPENT '+format(spent)));
 out.append(tag('b','NET '+signed(change),compare(change,0)<0?'negative':'positive'));
 if(extra)out.append(tag('span',extra));
}
function clearTrace(){
 activeTrace=null;cancelAnimationFrame(traceRaf);const canvas=$('#trace');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);$('#climber').hidden=true;
 cells.forEach(c=>c.classList.remove('flash','lit','muted','roll','stop','scatter-rise'));
 meters.forEach(({m})=>m.classList.remove('flash'));
}
function center(i){
 const f=$('.grid-frame').getBoundingClientRect(),r=cells[i].getBoundingClientRect();
 return [r.left-f.left+r.width/2,r.top-f.top+r.height/2];
}
function trace(p,start=true){
 activeTrace=p;cancelAnimationFrame(traceRaf);
 const f=$('.grid-frame').getBoundingClientRect(),canvas=$('#trace'),ratio=Math.min(2,devicePixelRatio||1);
 canvas.width=Math.ceil(f.width*ratio);canvas.height=Math.ceil(f.height*ratio);
 const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
 cells.forEach((c,i)=>{c.classList.toggle('lit',p.cells.includes(i));c.classList.toggle('muted',!p.cells.includes(i));});
 const tracks=p.trace.map(track=>track.map(center));
 const lengths=tracks.map(track=>track.slice(1).map((pt,i)=>Math.hypot(pt[0]-track[i][0],pt[1]-track[i][1])));
 const begin=performance.now();
 function frame(now){
  const t=start&&!reduced?Math.min(1,(now-begin)/620):1;
  ctx.clearRect(0,0,f.width,f.height);
  ctx.lineWidth=4;ctx.strokeStyle='#ffe3a2';ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#f89d24';ctx.shadowBlur=11;
  tracks.forEach((track,i)=>{
   let room=lengths[i].reduce((a,b)=>a+b,0)*t;
   ctx.beginPath();ctx.moveTo(...track[0]);
   for(let j=1;j<track.length&&room>0;j++){
    const segment=lengths[i][j-1],u=Math.min(1,room/Math.max(segment,.1)),[x,y]=track[j-1],[xx,yy]=track[j];
    ctx.lineTo(x+u*(xx-x),y+u*(yy-y));room-=segment;
   }
   ctx.stroke();
  });
  if(t<1)traceRaf=requestAnimationFrame(frame);
 }
 frame(begin);
}
async function climb(p,silent=false){
 const cub=$('#climber'), [a,b,c]=[...p.cells].reverse();
 cub.classList.remove('settled');cub.hidden=false;
 const move=i=>{if(!silent)sfx.play('climb',{gain:.72,rate:1+(2-Math.floor(i/5))*.08});const [x,y]=center(i);cub.style.left=x+'px';cub.style.top=y+'px';cells[i].classList.add('flash');};
 mascot('','climb');move(a);await sleep(300);move(b);await sleep(300);move(c);await sleep(300);
 react('climb','climb');
}
async function roll(board,free=false,voice=free?'none':roundVoicePhase(state.mind.counts.spin,state.buttonVoicePace),defense=false){
 $('.machine').dataset.honeyPipe='rolling';
 clearTrace();mode(defense?'DEFEND THE DEN':free?'FREE SPIN':'SPINNING');if(voice==='start'&&!defense){
  const vignette=state.mind.lastProp==='puff'&&(state.mind.counts.spin??0)%4===1?'vapeMundane':'start';
  say(vignette,'spin',reelLine('start',state.mind),undefined,'ambient');
 }
 cells.forEach(x=>x.classList.add('roll'));
 const owner=++busyOwner;
 const bed=sfx.play('reel',{gain:free?.55:.75,maxDelay:400});
 const controls=[...document.querySelectorAll('[data-brake]')];
 let frame=0,done,announced=false;
 const completed=new Promise(resolve=>{done=resolve;});
 const brakes=makeReelBrakes(board,(c,stopped,revealed)=>{
  for(const [i,v] of stopped){setSymbol(i,v);cells[i].classList.remove('roll');cells[i].classList.add('stop');}
  if(controls[c])controls[c].disabled=true;
  sfx.play('stop',{gain:.78,rate:.90+c*.075,pan:(c-2)*.15});
  $('#button-art').style.objectPosition=(45+c*2.4)+'% 93%';
  if(!defense&&voice==='turn'&&!announced&&revealed.length===3){
   announced=true;const seen=board.filter((_,i)=>revealed.includes(i%5)).map(id=>SYMBOLS[id].id);
   const highlight=seen.includes('pot')?'pot':seen.includes('wild')?'wild':null;
   say(reelVoiceKey(seen),'spin',reelLine('turn',state.mind,seen,highlight),highlight==='pot'?'snuffle':'idle','ambient');
  }
  if(revealed.length===5)done();
 });
 if(!free){
  activeBrakes=brakes;
  controls.forEach(b=>b.disabled=false);
 }
 const timer=setInterval(()=>{
  if(owner!==busyOwner)return;
  for(let i=0;i<15;i++)if(cells[i].classList.contains('roll'))setSymbol(i,(frame+i*7)%SYMBOLS.length);
  frame=(frame+5)%SYMBOLS.length;
 },60);
 const stops=Array.from({length:5},(_,c)=>setTimeout(()=>brakes.early(c),scaled((free?150:220)+c*150)));
 try{await completed;}
 finally{
  stops.forEach(clearTimeout);bed.stop();clearInterval(timer);activeBrakes=null;
  controls.forEach(b=>b.disabled=true);$('#button-art').style.objectPosition='';
 }
}
function overlay({title,n=null,detail='',duration=2300,large=false,delay=0,tick=true}){
 return new Promise(resolve=>{
  $('#win-shade').hidden=false;
  $('#win-shade').classList.toggle('normal',!large);
  $('#win-panel').classList.toggle('big',large);$('#win-panel').dataset.tone=title.includes('GRAND')?'grand':title.includes('FREE')||title.includes('POTS')?'bonus':'win';
  $('#win-tag').textContent=title;$('#win-detail').textContent=detail;
  $('#win-number').hidden=n===null;$('#win-number').textContent=n===null?'':'0';$('#win-number').title=n===null?'':exact(n);$('#win-panel').classList.toggle('absurd',isWide(n??0));
  const finish=$('#finish');finish.hidden=delay>0;
  const start=performance.now(),end=scaled(duration),reveal=scaled(delay);
  let raf,lastTick=-500;
  const close=()=>{
   cancelAnimationFrame(raf);finish.onclick=null;finishOverlay=null;$('#win-shade').hidden=true;resolve();
  };
  finish.onclick=close;finishOverlay=close;$('#overlay-stop').hidden=!state.bonus||!state.bonus.ran;
  function step(now){
   const t=Math.min((now-start)/Math.max(1,end),1);
   if(n!==null){
    const next=t>=1?format(n):format(round(ratio(n,Math.floor(10000*(1-(1-t)**4)),10000)));
    if(tick&&!reduced&&positive(n)&&next!==$('#win-number').textContent&&now-lastTick>142&&t<.96){
     lastTick=now;sfx.play('count',{gain:.44,rate:.94+t*.17,maxDelay:130});
    }
    $('#win-number').textContent=next;
   }
   if(now-start>=reveal)finish.hidden=false;
   if(t>=1)close();else raf=requestAnimationFrame(step);
  }
  raf=requestAnimationFrame(step);
 });
}
async function presentPaid(r,voice=roundVoicePhase(state.mind.counts.spin,state.buttonVoicePace)){
 const net=round(sub(r.gross,r.stake));
 const big=isBig(r), tone=settlementTone(r.gross,r.stake),cue=ordinaryPaidCue(r,voice,returnVoiceKey(r,big));
 button.paid(r.gross,r.stake);
 if(r.pattern){trace(r.pattern);if(r.pattern.id==='vertical'&&(big||fullCeremony))await climb(r.pattern);}
 if(r.tier>=0)meters[r.tier].m.classList.add('flash');
 if(r.bonus)cells.forEach((c,i)=>{if(r.board[i]===POT)c.classList.add('flash');});
 if(!r.gross&&!r.bonus){
  scene='loss';mode('NO MATCH');sfx.play('loss');
  const parts=[r.honeyBroke?'Honey Run ended · back to 1×':'',r.cloverHoney?'Clover earned '+format(r.cloverHoney)+' honey':''].filter(Boolean).join(' · ');
  settlement('NO PATTERN',0,r.stake,parts);
  if(cue)say(cue,r.honeyBroke?'loss':r.cloverHoney?'tentative':'idle',undefined,undefined,'outcome');
  await sleep(fullCeremony?1550:460);
  return;
 }
 if(r.gross){
  const title=r.grand?'GRIZZLY GRAND':r.tier>=0?TIERS[r.tier].name.toUpperCase():r.pattern?.name?.toUpperCase()??'PAYOUT';
  const info=[r.grand?'Board award '+format(r.grand)+' · Base pattern '+format(r.pay):'',r.honeyExtra?'Honey Run '+format(r.boost)+'× · added '+format(r.honeyExtra):'',r.honeyBroke?'Run ended · back to 1×':'',r.cloverHoney?'Clover +'+format(r.cloverHoney)+' honey':'',r.partExtra?PARTS[r.part]?.name+' +'+format(r.partExtra):'',r.charged?'Charged Wild':'',r.pattern?.wild?'Wild Paw completed the shape':''].filter(Boolean).join(' · ');
  settlement(title,r.gross,r.stake,info);
  sfx.play(r.grand?'grand':big?'big':compare(net,0)<=0?'net-down':'win');
  if(cue==='charge')bonusWords('charge','outcome');
  else if(cue)say(cue,r.grand||r.tier>=0?'honey':compare(net,0)>0?'idle':'tentative',undefined,undefined,big?'special':'outcome');
  mode(big?'BIG PAYOFF':tone==='return'?'PARTIAL RETURN':tone==='even'?'EVEN RETURN':'PATTERN FOUND');
  if(big||fullCeremony)
  await overlay({title,n:r.gross,detail:'RETURNED '+format(r.gross)+' · SPENT '+format(r.stake)+' · NET '+signed(net),
    duration:r.grand?7000:big?5000:2350,large:big,delay:0,tick:positive(net)});
  else await sleep(510);
 }
 if(r.bonus){
  sfx.play('scatter');see('bonusStart',{detail:'Three Honey Pots opened Free Spins.'});say('bonusStart','honey',undefined,undefined,'special');mode('HONEY POT FREE SPINS');cells.forEach((c,i)=>{if(r.board[i]===POT)c.classList.add('scatter-rise');});await sleep(300);
  await overlay({title:'HONEY POTS!!',detail:'Three Honey Pots land. Free Spins begin.',duration:1950,large:true});
  clearTrace();
  await overlay({title:'10 FREE SPINS',detail:'Every seventh Pawprint adds ten spins. Press Stop to pause.',duration:2450,large:true});
 }
 if(r.gross||r.bonus)scene='ready';
}
function settlePaid(r){
 const run=afterPaid(r,state.honeyPips,state.paidStreak);
 r.honeyBroke=run.broke;state.honeyPips=run.honeyPips;state.paidStreak=run.paidStreak;
 state.balance=round(add(state.balance,r.gross));
 state.board=r.board;state.pools=r.pools;state.pending=null;state.stage='ready';
 state.last={...r,kind:'paid'};state.workshop=collectPressure(state.workshop,r.paws??0);
 if(!sandbox&&!demo)state.workshop=noteBlueprints(state.workshop,r);
 state.hold=accrueHold(state.hold,r);
 if(r.gross)state.honey=add(state.honey,isBig(r)?3:1);
 if(r.cloverHoney)state.honey=add(state.honey,r.cloverHoney);
 if(r.gross||r.cloverHoney)promptEarned();
 if(isBig(r))state.belly++;
 if(r.bonus){state.bonus={...makeBonus(r.stake),devExtension:r.devExtension===true};state.stage='bonus';}
 see('paid',{gross:r.gross,honeyEarned:state.offer?.kind!=='later'&&(compare(r.gross,0)>0||positive(r.cloverHoney??0)),net:round(sub(r.gross,r.stake)),shape:r.pattern?.name,bear:SYMBOLS[r.pattern?.symbol]?.name,detail:(r.pattern?.name??(r.bonus?'Pots':'No pattern'))+' · net '+signed(round(sub(r.gross,r.stake)))},false);
 history({name:r.grand?'Grizzly Grand':r.tier>=0?TIERS[r.tier].name:r.pattern?.name??(r.bonus?'Honey Pot trigger':'No pattern'),gross:r.gross,spent:r.stake,result:{board:r.board,pattern:r.pattern,pay:r.pay,grand:r.grand,meter:r.meter,tier:r.tier,bonus:r.bonus,honeyExtra:r.honeyExtra,boost:r.boost,honeyBroke:r.honeyBroke,cheated:r.cheated,cloverHoney:r.cloverHoney,part:r.part,partExtra:r.partExtra,charged:r.charged}});
 save();
}
async function spin(useCharge=false){
 if(staleSave||!mayPlay())return;
 if(takeover?.active()){if(!useCharge)await takeover.spin();return;}
 if(busy||state.pending||state.pendingFree||state.bonus||demo||holdPending(state.hold)||useCharge&&!charged(state.workshop))return;
 if(compare(state.balance,state.stake)<0){cabinetNote('short','lowBalance');render();return;}
 void sfx.unlock();sfx.play('start');busy=true;cancelPose();sleepUntil=0;idle();denIdleFrom=Date.now();setVisit(false);hideReplay();see('spin',{detail:'Watched the reels.'},false);
 const startingOffer=readOffer(state.offer,state.honeyPrompt),offer=offerAction('spin');
 const skipped=startingOffer.kind==='pending'&&offer.kind==='skip';
 if(startingOffer.kind==='pending'){state.honeyPrompt=false;see(skipped?'skip':'pass',{detail:skipped?'Spun without answering the open honey offer.':'Continued without opening a honey offer.'},false);}
 const ordinaryVoice=roundVoicePhase(state.mind.counts.spin,state.buttonVoicePace);
 const voice=skipped&&ordinaryVoice==='start'?'skip':ordinaryVoice;
 const started=performance.now();
 try{
  const f=useCharge?null:forced;forced=null;
  const press=useCharge?chargeBoard(state.workshop):null;
  if(press)state.workshop=press.workshop;
  const raw=f?paidSpin(state,Math.random,sampleBoards[f.board],f.tier):paidSpin(state,Math.random,press?.board);
  const r=applyHoney(applyPart(raw,state.workshop,{sidegrades:!f&&!sandbox}),state.honeyPips);
  if(press)r.charged=true;
  if(f){r.cheated=true;state.cheated=true;}
  if(f?.extension&&r.bonus)r.devExtension=true;
  state.balance=round(sub(state.balance,r.stake));state.pending=r;state.stage='paid';save();render();
  if(voice==='skip')say('skip','idle',undefined,undefined,'ambient');
  await roll(r.board,false,voice);settlePaid(r);render();await presentPaid(r,voice);
  const remaining=(fullCeremony?2500:650)-(performance.now()-started);
  if(remaining>0)await new Promise(r=>setTimeout(r,remaining));
  showReplay(r);
 }catch(error){
  // Presentation can fail after the debit is committed. Never replace a saved draw.
  const committed=state.pending;
  if(committed&&!staleSave&&mayPlay()){
   settlePaid(committed);
   settlement('RECOVERED SPIN',committed.gross,committed.stake,'The committed roll settled once; no new roll was drawn.');
   showReplay(committed);
  }
  console.warn('Gilded Grizzly recovered a paid spin after the presentation stopped.',error);
 }finally{busy=false;idle();render();scheduleBonus();}
}
const BONUS_WORDS={
 charge:['It stuck a paw in there!','That was a Wild. It had the DARK paw.','The little light went out. Did we use it?'],
 paw:['One more till it spills over!','That’s the last empty paw, right there.','It needs the ONE in the corner.'],
 more:['It filled it! Does it do MORE now?','Those paws made it go again!','Wait, it didn’t stop. We got more!'],
 near:['There’s almost all paws now.','Two little empty ones. See?','Keep the yellow one, not that dark one.']
};
function bonusWords(key,kind='outcome'){const line=pickWords(BONUS_WORDS[key],state.mind.spoken);mascot(line,key==='more'?'honey':'idle',undefined,kind,key);}
function toggleBonus(){
 if(staleSave||!mayPlay()||!state.bonus||state.bonus.left===0)return;
 sfx.play('select');state.bonus.paused=!state.bonus.paused;save();render();
 if(state.bonus.paused){mode('FREE SPINS PAUSED');see('pause',{detail:'Paused Free Spins.'});say('paused','doze');}
 else{cancelPose();setVisit(false);see('resume',{detail:'Resumed Free Spins.'});say('resumed');mode('FREE SPINS');scheduleBonus();}
}
function scheduleBonus(){
 if(document.hidden||staleSave||!mayPlay()||busy||bonusTask||!state.bonus||state.bonus.paused||$('#modal').open)return;
 bonusTask=setTimeout(()=>{bonusTask=null;void nextFree();},scaled(450));
}
function settleFreeSnapshot(paused){
 if(staleSave||!mayPlay())return false;
 const b=state.pendingFree,next=settleCommittedFree(state,paused);
 if(!next)return false;
 state=next;
 if(positive(b.cloverHoney??0)){promptEarned();see('clover',{detail:'The reels gave Button '+format(b.cloverHoney)+' honey.'},false);}
 save();return !staleSave;
}
async function nextFree(){
 if(document.hidden||staleSave||!mayPlay()||!state.bonus||state.bonus.paused||busy||$('#modal').open)return;
 if(state.bonus.left<=0){await closeBonus();return;}
 busy=true;render();
 try{
  let b=state.pendingFree;
  if(!b){
   b=freeSpin(state.bonus,Math.random,(demo?.bonusDemo||state.bonus.devExtension===true)&&state.bonus.ran===0?illustrative.extension:null);
   b={...b,cloverHoney:cloverDrops(b,state.workshop,{sidegrades:!sandbox})};state.pendingFree=b;save();if(staleSave)return;
  }
  await roll(b.board,true);
  const paused=state.bonus.paused;if(!settleFreeSnapshot(paused))return;
  if(b.pattern){
   trace(b.pattern);
   if(b.pattern.id==='vertical')await climb(b.pattern);
   else if(b.grand){sfx.play('grand');say('fullWin','honey',undefined,undefined,'special');await overlay({title:'GRIZZLY GRAND',n:add(b.grand,b.pay),detail:'Added to the bonus total.',duration:7000,large:true,delay:2000});}
   else if(compare(b.pay,b.bonus.stake)>=0)sfx.play('win',{gain:.47});
  }
  const paws=b.board.filter(k=>k===PAW).length;
  const cue=bonusBoardCue({...b,pawprints:paws});
  if(paws)see('paw',{detail:paws+' pawprints.'});
  if(cue==='more')bonusWords('more','special');
  else if(cue==='pawLast'||cue==='near')bonusWords(cue==='pawLast'?'paw':'near');
  else if(cue==='paw'||cue==='cloverHit')say(cue,'tentative',undefined,undefined,'outcome');
  if(b.extensions){sfx.play('extend');mode('+'+(b.extensions*10)+' FREE SPINS');}
  else mode(paused?'FREE SPINS PAUSED':'FREE SPINS');
  settlement(b.extensions?'TRAIL FILLED':b.pattern?.name?.toUpperCase()??'FREE SPIN',add(b.pay,b.grand),0,[b.extensions?'Every seventh Pawprint adds ten.':'',b.cloverHoney?'Clover +'+format(b.cloverHoney)+' honey':''].filter(Boolean).join(' · '));
  render();
 }finally{busy=false;render();}
 if(state.bonus?.left===0){await closeBonus();return;}
 scheduleBonus();
}
async function closeBonus({show=true}={}){
 if(busy||staleSave||!mayPlay())return;
 const b=state.bonus,next=closeExhaustedFree(state);
 if(!next)return;
 busy=true;state=next;promptEarned();hideReplay();
 see('bonusEnd',{detail:b.ran+' free spins completed.'},false);
 save();render();
 try{
  if(!staleSave){
   settlement('BONUS TOTAL',b.total,0,b.ran+' free spins');
   if(show){
    if(positive(b.total))sfx.play('bonus-end');say('bonusEnd','honey',undefined,undefined,'special');
    await overlay({title:'FREE SPINS TOTAL',n:b.total,detail:b.ran+' free spins · No credits spent',duration:4000,large:true,delay:1100});
   }
  }
 }finally{
  busy=false;scene='ready';mode('THE REELS ARE READY');idle();render();
  if(demo)finishDemo();
 }
}
function finishDemo(){
 if(!demo)return;
 const original=demo.from;button.lossStreak=demo.streak;demo=null;state=original;
 clearTrace();drawBoard(state.board??startBoard);mode('THE REELS ARE READY');scene='ready';mascot('SPIN!!','idle');
 settlement('PRACTICE COMPLETE',null,0,'Your play balance did not change.');showReplay(state.last?.kind==='paid'?state.last:null);render();idle();
}
async function runDemo(id){
 if(busy||state.bonus||demo)return;
 cancelPose();void sfx.unlock();sfx.play('start');$('#modal').close();setVisit(false);hideReplay();demo={from:state,bonusDemo:id==='bonus',streak:button.lossStreak};state={...initial(),stake:10,mind:makeMind(Date.now()),den:readDen(),workshop:readWorkshop()};busy=true;render();
 const r=paidSpin(state,Math.random,illustrative[id],-1);
 if(r.bonus)state.bonus=makeBonus(r.stake);
 try{
  await roll(r.board);await presentPaid(r);
  if(r.bonus){state.bonus.paused=true;mode('PRACTICE BONUS PAUSED');}
  else{
   busy=false;settlement('PRACTICE · BALANCE UNCHANGED',r.gross,r.stake);
   await overlay({title:'PRACTICE COMPLETE',detail:'This board did not change your balance or progress.',duration:1800});
   finishDemo();
  }
 }finally{busy=false;render();}
}
function open(title){$('#dialog-title').textContent=title;const c=$('#dialog-content');c.replaceChildren();if(!$('#modal').open)$('#modal').showModal();return c;}
function addButton(host,label,fn){const b=tag('button',label);b.type='button';b.onclick=fn;host.append(b);return b;}
function section(parent,title,copy){parent.append(tag('h3',title));if(copy)parent.append(tag('p',copy));}
function table(headers){const tb=tag('table'),th=tag('thead'),tr=tag('tr');headers.forEach(h=>tr.append(tag('th',h)));th.append(tr);tb.append(th,tag('tbody'));return tb;}
function row(t,items){const tr=tag('tr');items.forEach((v,i)=>{const cell=tag('td',typeof v==='string'?v:undefined,i===0?'':'numeric');if(v instanceof Node)cell.append(v);tr.append(cell);});t.tBodies[0].append(tr);return tr;}
function demoMenu(){
 if(demo&&state.bonus){const c=open('Leave the practice bonus?');c.append(tag('p','Your real balance and progress will stay the same.'));addButton(c,'Leave practice',()=>{if(busy)return;$('#modal').close();finishDemo();});return;}
 if(busy||state.bonus)return;
 const c=open('Practice boards');c.append(tag('p','Select a fixed board to see a result. Practice does not change your play balance, honey, or meters.'));
 const box=tag('div',undefined,'dialog-actions');c.append(box);
 for(const [id,name] of [['loss','Plain loss'],['vertical','Vertical match · 7 back on 10'],['arrow','Arrow · big payoff'],['bonus','Free Spins · extension'],['full','Grizzly Grand'],['wild','Wild Paw + Super Honeycomb'],['clover','Clover honey']])addButton(box,name,()=>void runDemo(id));
}
function paytable(){
 cabinetNote('paytable','rules');
 const c=open('Paytable');
 c.append(tag('p','Match symbols in a shape. Wild Paw can stand in for a paying tile, but the shape needs at least one real copy. The board pays one highest shape. If shapes tie, the game pays the higher amount.'));
 const cards=tag('div',undefined,'patterns');
 for(const shape of SHAPES){
  const p=PATTERNS.find(x=>x.id===shape.id), card=tag('div',undefined,'pattern-card'),grid=tag('div',undefined,'mini-board');
  for(let i=0;i<15;i++)grid.append(tag('i',undefined,p.cells.includes(i)?'on':''));
  card.append(tag('b',shape.name),grid,tag('span',shape.count+' cells · ×'+shape.mult));
  cards.append(card);
 }
 c.append(cards);
 section(c,'Payout calculator','Pick a symbol and shape. This is a preview at your current stake; it does not spin or charge credits.');
 const calc=tag('div',undefined,'payout-calc');
 const calcSelect=(id,label,list)=>{
  const shell=tag('label',label),select=tag('select');select.id=id;
  list.forEach(([v,n])=>{const o=tag('option',n);o.value=v;select.append(o);});shell.append(select);calc.append(shell);return select;
 };
 const which=calcSelect('preview-symbol','Symbol',SYMBOLS.filter(s=>s.value>0).map(s=>[s.id,s.name]));
 const how=calcSelect('preview-shape','Matching shape',SHAPES.map(s=>[s.id,s.name]));
 const result=tag('output');result.htmlFor='preview-symbol preview-shape';calc.append(result);c.append(calc);
 const price=()=>{
  const sym=SYMBOLS.find(s=>s.id===which.value),shape=SHAPES.find(s=>s.id===how.value),stake=state.stake;
  const pay=round(mul(stake,sym.value*shape.mult));
  const grand=shape.id==='full'?round(mul(TOP,stake)):0;
  const example=applyPart({gross:pay,pay,pattern:{symbol:SYMBOLS.indexOf(sym),wild:0}},state.workshop);
  const extra=applyHoney(example,state.honeyPips).honeyExtra;
  result.textContent=format(stake)+' × '+sym.value+' × '+shape.mult+' = '+format(pay)+(example.partExtra?' · '+PARTS[example.part].name+' +'+format(example.partExtra):'')+(extra?' · Honey Run +'+format(extra):'')+(grand?' · Grizzly Grand +'+format(grand):'')+' · Net '+signed(round(sub(add(add(add(pay,example.partExtra),extra),grand),stake)));
 };
 which.onchange=price;how.onchange=price;price();
 const t=table(['Symbol','Value × stake','Role']);
 for(const s of SYMBOLS){const cell=tag('span',undefined,'symbol-row');cell.append(image(art(s.id)),document.createTextNode(s.name));row(t,[cell,String(s.value),s.type==='scatter'?'Free Spins trigger':s.type==='special'?'Paw trail':s.type==='wild'?'Substitutes for a paying tile':s.type==='clover'?'3+ give one honey drop':s.type==='super'?'High-value matching tile':s.type]);}
 c.append(t);
 section(c,'Special symbols','Wild Paw matches paying symbols only, not Honey Pots, Pawprints, Clover, or the Grand board. Three or more Clovers give Button one honey drop on a paid or free board, never a credit payout. Super Honeycomb and Super Salmon pay more than regular symbols.');
 section(c,'Honey Run','Every drop adds 0.25× to paid matching shapes with no cap. A paid spin returning zero credits resets the run. Partial returns and break-even keep it. Jackpots and Free Spins don’t use the multiplier.');
 section(c,'Hold Ticket','Every '+HOLD_INTERVAL+' ordinary Classic paid spins earns one optional ticket. Only one ticket can be saved; progress pauses one spin short of the next. Hold one tile and respin the other fourteen at no cost. Earned stake determines base shape payout; no honey, meter, Free Spins, or parts. Progress: '+(state.hold?.progress??0)+' / '+HOLD_INTERVAL+'.');
 section(c,'Honey Pot Free Spins','Land three Honey Pots anywhere. Start with ten free spins. Every seventh Pawprint adds ten spins. Press Stop to pause. Press Resume to continue.');
 section(c,'Jackpots','Each paid spin adds 0.5% of the stake to the four meters. A paid spin can award one meter. The meter resets after an award. Grizzly Grand is separate. It is not a fifth meter.');
}
function album(){
 const c=open('Button’s keepsakes'),found=state.lodge??[];
 c.append(tag('p',found.length+' / '+Object.keys(KEEPSAKES).length+' found. All five can be found without spinning again. A saved drop is only needed for Sticky paw.'));
 const grid=tag('div',undefined,'lodge-collection');c.append(grid);
 for(const [id,k] of Object.entries(KEEPSAKES)){
  const f=tag('figure',undefined,'lodge-card'),known=found.includes(id);
  f.append(image(known?bear(k.pose):art('paw')),tag('figcaption',known?k.name:'Not found'),tag('p',known?'Saved in your keepsakes.':k.hint));
  grid.append(f);
 }
}
function bearGuide(){
 cabinetNote('guide','guide');
 const c=open('Bears of the Gilded Lodge');
 c.append(tag('p','Four bear families live on the reels. Each has an adult and a cub symbol. Values below are per credit staked, before the shape multiplier.'));
 const grid=tag('div',undefined,'bear-guide-grid');c.append(grid);
 for(const [adult,cub,note] of FAMILY_NOTES){
  const f=tag('article',undefined,'bear-family'),a=SYMBOLS.find(x=>x.id===adult);
  f.append(tag('h3',a.name));
  const pair=tag('div',undefined,'bear-pair');
  for(const id of [adult,cub]){
   const s=SYMBOLS.find(x=>x.id===id),v=tag('div');
   v.append(image(art(s.id),s.name),tag('b',(s.type==='adult'?'Adult':'Cub')+' · ×'+s.value));pair.append(v);
  }
  f.append(pair,tag('p',note));grid.append(f);
 }
 const b=addButton(c,'Ask Button which one he likes',()=>{if(canVisit()){cancelPose();idle();react('field','sniff');$('#modal').close();$('#touch-button').focus({preventScroll:true});}});b.disabled=!canVisit();
}
function archivedSpin(x){
 const c=open(x.name+' · saved spin'),r=x.result;
 addButton(c,'Back to spin log',log);
 const summary=tag('div',undefined,'log-summary');
 for(const value of ['Returned '+format(x.gross),'Staked '+format(x.spent),'Net '+signed(round(sub(x.gross,x.spent)))])summary.append(tag('span',value));c.append(summary);
 if(r?.board?.length===15){
  const board=tag('div',undefined,'log-review');board.setAttribute('aria-label','Saved 3 by 5 board');board.setAttribute('role','group');
  r.board.forEach((v,i)=>{const sym=SYMBOLS[v];if(!sym)return;const match=r.pattern?.cells.includes(i),pic=image(art(sym.id),sym.name+(match?', matching cell':''));if(match)pic.className='match';board.append(pic);});
  c.append(board);
 }
 if(r?.kind==='hold')c.append(tag('p','Hold Ticket: '+format(r.baseStake)+' reference stake, zero credits spent. Held tile '+(r.held+1)+'.'));
 if(r?.pattern)c.append(tag('p',format(r.baseStake??x.spent)+' × '+SYMBOLS[r.pattern.symbol].value+' × '+r.pattern.mult+' = '+format(r.pay)+' pattern return.'));
 if(r?.honeyExtra)c.append(tag('p','Honey Run ×'+format(r.boost)+' added '+format(r.honeyExtra)+' credits to the base pattern return.'));
 if(r?.honeyBroke)c.append(tag('p','This spin returned zero credits. It ended the Honey Run.'));
 if(r?.cloverHoney)c.append(tag('p','Clover awarded '+format(r.cloverHoney)+' honey, not credits.'));
 if(r?.partExtra)c.append(tag('p',PARTS[r.part]?.name+' added '+format(r.partExtra)+' credits before the Honey Run boost.'));
 if(r?.charged)c.append(tag('p','This spin used a charged Wild Paw.'));
 if(r?.pattern?.wild)c.append(tag('p',r.pattern.wild+' Wild Paw '+(r.pattern.wild===1?'filled one gap.':'filled gaps.')));
 if(r?.cheated)c.append(tag('p','Forced outcome from Cheats.','muted-copy'));
 if(r?.meter)c.append(tag('p',TIERS[r.tier].name+': '+format(r.meter)+' returned.'));
 if(r?.grand)c.append(tag('p','Grizzly Grand: '+format(r.grand)+' returned.'));
 if(r?.bonus)c.append(tag('p','This board also opened Honey Pot Free Spins.'));
 c.append(tag('p','Review only. The live reels and balance do not change.','muted-copy'));
}
function log(){
 cabinetNote('stats','log');
 const c=open('Spin log');
 if(!state.history.length){c.append(tag('p','No spins yet.'));return;}
 if(state.cheated)c.append(tag('p','Cheats have been used in this save.','muted-copy'));
 const total=summarize(state.history),summary=tag('div',undefined,'log-summary');
 c.append(tag('p','Last '+state.history.length+' records, including completed bonuses. Practice is not logged.'));
 for(const v of ['Returned '+format(total.won),'Staked '+format(total.spent),'Net '+signed(total.net)])summary.append(tag('span',v));c.append(summary);
 const t=table(['Result','Returned','Spent','Net']);
 state.history.forEach(x=>{
  const label=x.result?tag('button',x.name):x.name;
  if(x.result){label.type='button';label.onclick=()=>archivedSpin(x);}
  row(t,[label,format(x.gross),format(x.spent),signed(round(sub(x.gross,x.spent)))]);
 });c.append(t);
}
function settings(){
 if(takeover?.inFlight())return;
 const c=open('Cabinet settings');
 c.append(tag('p','Button uses text only. The cabinet plays sound effects when sound is on. Bear Bucks have no real value. Your balance and bonus stay in this browser.'));
 if(protectedSave){
  c.append(tag('p','The unreadable save is protected from overwrites. Copy the original before you choose Reset this cabinet.'));
  addButton(c,'Show original save text',()=>{const box=document.createElement('textarea');box.readOnly=true;box.rows=7;box.setAttribute('aria-label','Original save text');box.value=loadedSave??'';c.append(box);box.select();});
 }
 if(!storeAvailable||saveLease==='fallback')c.append(tag('p','Safe saving is unavailable here. Play lasts until you close this page.'));
 const audio=tag('section',undefined,'audio-preferences');
 const vl=tag('label','Sound effects volume');vl.htmlFor='sound-volume';
 const vol=document.createElement('input');vol.id='sound-volume';vol.type='range';vol.min='0';vol.max='100';vol.value=String(Math.round(sfx.prefs.volume*100));
 const pc=tag('output',vol.value+'%');pc.htmlFor=vol.id;
 vol.oninput=()=>{sfx.set(sfx.prefs.enabled,Number(vol.value)/100);pc.value=vol.value+'%';};
 vol.onchange=()=>sfx.play('select',{gain:.74});
 const controls=tag('div',undefined,'dialog-actions');
 const toggle=addButton(controls,sfx.prefs.enabled?'Mute effects':'Enable effects',()=>{
  flipSound();toggle.textContent=sfx.prefs.enabled?'Mute effects':'Enable effects';preview.disabled=!sfx.prefs.enabled;
 });
 const preview=addButton(controls,'Preview win sound',()=>{void sfx.unlock();sfx.play('win');});preview.disabled=!sfx.prefs.enabled;
 audio.append(vl,vol,pc,controls);c.append(audio);
 const denToggle=addButton(c,state.takeover?.disabled?'Enable optional den fight':'Turn optional den fight off',()=>{takeover.quiet(!state.takeover?.disabled);denToggle.textContent=state.takeover?.disabled?'Enable optional den fight':'Turn optional den fight off';});denToggle.disabled=takeover.active();
 const talkLabel=tag('label','Button’s everyday talk');talkLabel.htmlFor='button-voice-pace';
 const talk=document.createElement('select');talk.id='button-voice-pace';
 for(const name of ['quiet','normal','chatty']){const option=tag('option',name[0].toUpperCase()+name.slice(1));option.value=name;talk.append(option);}
 talk.value=voicePace(state.buttonVoicePace);talk.onchange=()=>{state.buttonVoicePace=voicePace(talk.value);save();};
 c.append(talkLabel,talk);
 const box=tag('div',undefined,'dialog-actions');c.append(box);
 const ceremony=addButton(box,fullCeremony?'Full ceremony: on':'Full ceremony: off',()=>{
  fullCeremony=!fullCeremony;ceremony.textContent=fullCeremony?'Full ceremony: on':'Full ceremony: off';
  ceremony.setAttribute('aria-pressed',String(fullCeremony));try{localStorage.setItem('gilded-grizzly-full-ceremony',String(fullCeremony));}catch{}
 });
 ceremony.setAttribute('aria-pressed',String(fullCeremony));
 const quiet=addButton(box,state.den.quietVisits?'Quiet creek visits: On':'Quiet creek visits: Off',()=>{
  state.den={...state.den,quietVisits:!state.den.quietVisits};quiet.textContent=state.den.quietVisits?'Quiet creek visits: On':'Quiet creek visits: Off';save();renderDen();
 });
 quiet.setAttribute('title','Allow uninvited creek visitors. You can still invite a quiet visit yourself.');
 const refill=addButton(box,'Refill to 1,000',refillBalance);
 refill.disabled=!mayPlay()||busy||!!state.bonus||!!demo||compare(state.balance,START)>=0;
 const wipe=addButton(box,'Reset this cabinet…',()=>{
  if(busy||state.bonus||demo)return;
  const k=open('Reset this cabinet?');k.append(tag('p','This resets the local credit balance, meters, honey, Honey Run, keepsakes, den objects, cabinet parts, Button’s memory, and spin log.'));
  addButton(k,'Keep playing',()=>$('#modal').close());
  addButton(k,'Reset all local progress',()=>{protectedSave=false;state={...initial(),mind:makeMind(Date.now()),den:readDen(),workshop:readWorkshop()};cancelPose();setVisit(false);lastAsk=0;sleepUntil=0;hideReplay();button.lossStreak=0;clearTrace();drawBoard(startBoard);mascot('SPIN!!','idle');scene='ready';mode('THE REELS ARE READY');settlement('AT THE TABLE',null,0,'Choose a stake and spin.');save();render();$('#modal').close();});
 });
 wipe.disabled=saveLease!=='writer'||busy||!!state.bonus||!!demo||takeover?.active();
 if(demo&&state.bonus&&!busy)addButton(box,'Leave practice',()=>{$('#modal').close();finishDemo();});
}
function mathSheet(){
 const c=open('Math sheet · play-credit model');
 c.append(tag('p','This is a simulation, not an audited or regulated game. A return estimate does not predict the next spin.'));
 section(c,'Honey Run','This sheet describes the Honeypunk base game without installed parts or Charged Spins. In the current cabinet a served drop adds an uncapped 0.25× to paid pattern payouts, not jackpots, the board award, or Free Spins. Only a zero-credit paid spin resets it. The simulation excludes boosts and cheats.');
 section(c,'Proposed weights','Each cell draws independently. A different stake changes the payout amount. It does not change symbol or meter odds.');
 const t=table(['Symbol','Paid cell','Free cell']);
 for(let i=0;i<SYMBOLS.length;i++)row(t,[SYMBOLS[i].name,(WEIGHTS[i]*100).toFixed(2)+'%',(FREE_WEIGHTS[i]*100).toFixed(2)+'%']);
 c.append(t);
 section(c,'Meter triggers','The four meter draws are mutually exclusive on a paid spin. Free Spins do not draw a meter prize. Each meter seed is a multiple of the current stake. Accrued Bear Bucks are fixed amounts.');
 const j=table(['Meter','Seed × stake','Trigger']);
 for(const m of TIERS)row(j,[m.name,format(m.seed),'1 in '+format(m.odds)]);c.append(j);
 const p=WEIGHTS[POT],q=1-p,trigger=1-q**15-15*p*q**14-105*p*p*q**13;
 const grand=WEIGHTS.reduce((x,y,i)=>x+(i===WILD||i===CLOVER?0:y**15),0);
 section(c,'Scatters and board fill','A paid board triggers Free Spins about once per '+format(Math.round(1/trigger))+' spins. The extra Grizzly Grand award is '+format(TOP)+'× the stake. The exact paid board-fill chance is about 1 in '+format(Math.round(1/grand))+'.');
 section(c,'Resolution and layout','Higher shapes absorb lower shapes. The outer-row/middle-row diagrams in the Paytable are the cabinet’s layout definitions. Ties use the higher payout; if both still tie, the first scanned shape is shown.');
 section(c,'Simulation report');const report=tag('a','Open math and verification notes');report.href='./math-notes.html';report.target='_blank';report.rel='noopener';c.append(report);
}
const sampleBoards={...illustrative,even:[4,1,2,3,9,4,5,7,8,9,4,11,6,1,3]};
const pretty={guest:'Creek visitor',shelf:'Touched an object',sit:'Sat together',arrange:'Arranged three things',return:'Came back',paid:'Settled spin',feed:'Shared honey',refuse:'Said no',later:'Said not yet',
 awake:'Woke up',bedding:'Blanket + pillow',wait:'Asked for honey',replay:'Reviewed a board',stake:'Changed stake',
 guide:'Opened bear guide',paytable:'Opened paytable',stats:'Opened spin log',bonusStart:'Opened Free Spins',bonusEnd:'Finished Free Spins'};
function memoryPanel(){
 const c=open('Button’s memory'),m=state.mind;
 c.append(tag('p','Button notices what you do. He can remember it after you leave. Nothing he remembers changes what the reels draw.'));
 section(c,'What he wants now',GOALS[m.goal]);
 const skills=tag('div',undefined,'pill-set');c.append(skills);
 for(const [name,value] of [['Honey shared',m.counts.feed],['Visits',m.counts.visit],['Times told no',m.counts.refuse],['Pinecone games',m.counts.toy]])skills.append(tag('span',name+' · '+(value??0)));
 if(m.lastOffer==='later'||m.lastOffer==='refuse')c.append(tag('p',m.lastOffer==='later'?'He remembers you said not yet.':'He remembers you refused.'));
 if(m.lastShape)c.append(tag('p','Last pattern he saw: '+m.lastShape+(m.lastBear?' with '+m.lastBear+'.':'.')));
 const dossier=tag('a','Read Button’s full character dossier');dossier.href='./button-dossier.html';c.append(dossier);
 section(c,'Words he’s already said');
 c.append(tag('p',(m.spoken?.length??0)+' distinct lines remembered. He looks for a line he hasn’t used in that situation before he repeats one.'));
 const words=tag('ol');for(const [line,times] of [...(m.spoken??[])].slice(-8).reverse())words.append(tag('li','“'+line+'”'+(times>1?' · said '+times+' times':'')));
 if(words.children.length)c.append(words);
 if(state.takeover?.outcome)c.append(tag('p',state.takeover.outcome==='lost'?'He remembers when the older cub took his blanket spot.':'He remembers keeping his den after you brought him honey.'));
 const traceRows=readBeats(state.buttonBeats);
 if(traceRows.length){
  const details=tag('details');details.className='button-receipt';
  details.append(tag('summary','Why Button said that · recent cues'));
  const ol=tag('ol');
  for(const x of traceRows.slice(-10).reverse())ol.append(tag('li',x.trigger+' · '+x.text));
  details.append(ol);c.append(details);
 }
 section(c,'Recent activities');
 const list=tag('ol');c.append(list);
 for(const h of m.history.slice(-10).reverse())list.append(tag('li',(pretty[h.kind]??h.kind[0].toUpperCase()+h.kind.slice(1))+(h.detail?' · '+h.detail:'')));
 if(!list.children.length)c.append(tag('p','Tap him or visit to make a first memory.'));
}
function propMenu(){
 const c=open('Button’s prop shelf');
 c.append(tag('p','Pick a prop and watch Button use it. Drinks, food, and naps affect what he wants next. Props don’t cost chips.'));
 const tools=tag('div',undefined,'dialog-actions dev-controls');c.append(tools);
 for(const [id,name] of Object.entries(PROPS)){
  const b=addButton(tools,name,()=>{
   if(!canVisit()||demo)return;$('#modal').close();prop(id);$('#touch-button').focus({preventScroll:true});
  });b.disabled=!canVisit()||!!demo;
 }
}
function enterSandbox(){
 if(sandbox||busy||state.bonus||demo)return;
 sandbox={original:state,loss:button.lossStreak,ask:lastAsk,featuredCreek};forced=null;
 state=structuredClone(state);lastAsk=0;sleepUntil=0;cancelPose();render();devMenu();
}
function leaveSandbox(){
 if(!sandbox||busy||takeover?.inFlight()||demo)return;
 state=sandbox.original;button.lossStreak=sandbox.loss;lastAsk=sandbox.ask;featuredCreek=sandbox.featuredCreek;sandbox=null;forced=null;
 sleepUntil=0;cancelPose();setVisit(false);clearTrace();drawBoard(state.board??startBoard);
 mode(state.bonus?'FREE SPINS PAUSED':'THE REELS ARE READY');
 if(state.last)settlement('LAST MAIN SPIN',state.last.gross,state.last.stake);
 else settlement('AT THE TABLE',null,0,'Back in the main cabinet.');
 showReplay(state.last?.kind==='paid'?state.last:null);
 if($('#modal').open)$('#modal').close();mascot('We’re back right HERE.','idle');idle();render();
}
function cheatTotals(){
 const c=open(sandbox?'Exact amounts · practice copy':'Exact cheats · main cabinet');
 c.append(tag('p','Apply replaces only the selected amount. You can use whole numbers or notation such as 1e30.'));
 const apply=(key,v)=>{
  if(busy||demo)return;state[key]=v;state.cheated=true;
  if(key==='honey'){
   const has=positive(v);state.honeyPrompt=has;state.offer=reconcileOffer(null,{prompt:false,hasHoney:has});if(has)promptEarned();state.mind={...state.mind,waiting:has,lastOffer:has?'pending':'',waitStep:0,goal:has?'honey':'watch'};
  }
  save();render();$('#modal').close();
 };
 quantityField(c,{label:'Set Bear Bucks',id:'cheat-exact-bucks',value:whole(state.balance),allowZero:true,onSubmit:v=>apply('balance',v)});
 quantityField(c,{label:'Set saved honey drops',id:'cheat-exact-honey',value:state.honey,allowZero:true,onSubmit:v=>apply('honey',v)});
}
function devMenu(){
 const c=open(sandbox?'Cheats · practice copy':'Cheats · main cabinet');
 if(!state.bonus&&!busy&&!demo&&!takeover.active())for(const [title,which] of [['Practice den fight · random','natural'],['Practice den fight · winning shape','win'],['Practice den fight · four blanks','loss']]){
  addButton(c,title,()=>{if(!sandbox)enterSandbox();if(!sandbox)return;if($('#modal').open)$('#modal').close();takeover.practice(which);});
 }

 if(!state.bonus&&!busy&&!demo&&!takeover.active())addButton(c,'Practice the workshop',()=>{
  if(!sandbox)enterSandbox();
  if(!sandbox||workshopLocked())return;
  Object.assign(state,workshopPracticeSeed());
  state.workshopReceiptKey='dual';state.last=workshopPracticeReceipt('dual',state.workshop);
  state.board=state.last.board;
  drawBoard(state.board);showReplay(state.last);render();workshopPracticeMenu();
 });
 c.append(tag('p',sandbox?'Practice copy active. Changes here are discarded on exit.':'These controls change your actual saved cabinet in this browser. Credits and honey stay added after reload. Play credits only.'));
 const controls=tag('div',undefined,'dialog-actions dev-controls');c.append(controls);
 const lock=busy||!!demo||takeover.active();
 const buttonAction=(label,fn,{bonus=true,cheat=true}={})=>{
  const b=addButton(controls,label,()=>{
   if(busy||demo||takeover.active()||(!bonus&&state.bonus))return;
   if(cheat)state.cheated=true;
   fn();save();render();
  });b.disabled=lock||(!bonus&&!!state.bonus);return b;
 };
 buttonAction('Add 10,000 play credits',()=>{state.balance=round(add(state.balance,10000));$('#modal').close();});
 buttonAction('Add 20 honey drops',()=>{
  state.honey=add(state.honey,20);promptEarned();
  state.mind={...state.mind,waiting:true,lastOffer:'pending',waitStep:0,goal:'honey'};
  $('#modal').close();
 });
 buttonAction('Add a trillion honey drops',()=>{state.honey=add(state.honey,'1000000000000');promptEarned();state.mind={...state.mind,waiting:true,lastOffer:'pending',waitStep:0,goal:'honey'};$('#modal').close();});
 buttonAction('Charge the pressure chamber',()=>{state.workshop={...state.workshop,pressure:add(state.workshop.pressure,PRESSURE)};$('#modal').close();});
 buttonAction('Set exact credits or honey',cheatTotals,{cheat:false});
 buttonAction('Set Honey Run to 3×',()=>{state.honeyPips=GAUGE_PIPS;$('#modal').close();});
 buttonAction('Let Button vape',()=>{$('#modal').close();prop('puff');},{cheat:false,bonus:false});
 buttonAction('Motion and props',propMenu,{cheat:false});
 buttonAction('Inspect memory',memoryPanel,{cheat:false});
 if(sandbox)buttonAction('Bank a sample Hold Ticket',()=>{
  if(takeover.active())return;
  const h=readHold(state.hold);
  const serial=h.serial>=Number.MAX_SAFE_INTEGER?1:h.serial+1;
  state.hold={progress:0,serial,ticket:{id:serial,stake:state.stake,first:null,held:null,final:null}};
  $('#modal').close();
 },{cheat:false,bonus:false});
 if(sandbox){
  if(!creekActive(state.den))buttonAction('Rehearse a naturally timed older cub arrival',()=>{
   $('#modal').close();actor.stop();sleepUntil=0;featuredCreek=false;
   state.den={...state.den,guest:null,guestUntil:0,guestAt:Date.now(),quietVisits:false};
   state.mind={...state.mind,lossRun:0};takeover.rehearseArrival();
  },{cheat:false,bonus:false});
  buttonAction('Try the creek cub’s stone visit',()=>{
   $('#modal').close();beginCreek(true);
  },{cheat:false,bonus:false});
  if(!creekActive(state.den))buttonAction('Rehearse a naturally timed creek return',()=>{
   if(takeoverOn())return;
   $('#modal').close();
   const now=Date.now(),d=state.den;
   state.den={...d,visits:Math.max(2,Math.ceil(d.visits/2)*2),cubVisits:Math.max(d.cubVisits,1),guest:null,guestUntil:0,
    guestAt:now-90001,stone:d.stone??'nest',featureCooldown:0,quietVisits:true};
   featuredCreek=false;denIdleFrom=now-22001;
   tickDen(now,0,FEATURED_VISIT_DELAY);
  },{cheat:false,bonus:false});
  if(creekActive(state.den))buttonAction('Advance the creek visit’s natural timer',()=>{
   if(takeoverOn())return;
   $('#modal').close();tickDen(Date.now(),state.den.creek.remaining);
  },{cheat:false,bonus:false});
 }
 section(c,'Force the next spin','Uses your current stake and Honey Run. The result and payout are saved unless you entered the practice copy.');
 const outcomes=tag('div',undefined,'dialog-actions dev-controls');c.append(outcomes);
 for(const [label,board,tier,ext] of [['Plain loss','loss',-1,false],['Partial pattern','vertical',-1,false],['Base break-even','even',-1,false],['Bear match profit','arrow',-1,false],['Mini Cub jackpot','loss',0,false],['Free Spins + extension','bonus',-1,true],['Grizzly Grand','full',-1,false],['Wild Paw + Super Honeycomb','wild',-1,false],['Triple Clover','clover',-1,false]]){
  const b=addButton(outcomes,label,()=>{
   if(busy||state.bonus||demo||compare(state.balance,state.stake)<0)return;
   forced={board,tier,extension:ext};$('#modal').close();void spin();
  });b.disabled=lock||!!state.bonus||compare(state.balance,state.stake)<0;
 }
 if(state.bonus?.paused&&sandbox)buttonAction('End practice bonus',()=>{state.bonus=null;state.pendingFree=null;state.stage='ready';mode('PRACTICE COPY READY');$('#modal').close();});
 section(c,'Try without saving');
 if(sandbox)addButton(c,'Leave practice copy',leaveSandbox).disabled=lock;
 else addButton(c,'Enter practice copy',enterSandbox).disabled=lock||!!state.bonus;
}
function workshopPracticeMenu(){
 if(!sandbox||workshopLocked())return;
 const c=open('Workshop · practice receipts');
 c.append(tag('p','Only in this disposable practice copy: all six parts are available, standard parts are level 1, and play credits are seeded once when starting. Receipt buttons put fixed boards in your log preview without taking a stake, awarding credits, or changing installed parts.'));
 const row=tag('div',undefined,'dialog-actions');c.append(row);
 const status=tag('p','Showing: '+(WORKSHOP_RECEIPTS[state.workshopReceiptKey]??WORKSHOP_RECEIPTS.dual));status.setAttribute('aria-live','polite');
 for(const [id,title] of Object.entries(WORKSHOP_RECEIPTS))addButton(row,title,()=>{
  if(!sandbox||workshopLocked())return;
  const r=workshopPracticeReceipt(id,state.workshop);if(!r)return;
  state.workshopReceiptKey=id;state.last=r;state.board=r.board;
  drawBoard(state.board);showReplay(r);settlement('PRACTICE RECEIPT',r.gross,r.stake,'Comparison fixture; no credits transferred.');
  status.textContent='Showing: '+title;render();
 });
 c.append(status);
 addButton(c,'Open the brass latch',workshopMenu);
 addButton(c,'Leave practice copy',leaveSandbox);
}
function latestWorkshopReceipt(){
 if(state.last?.kind==='paid'&&state.last.board)return state.last;
 const row=state.history.find(x=>x.result?.board&&positive(x.spent));
 return row?{...row.result,stake:row.spent,gross:row.gross}:null;
}
function workshopLocked(){return !!takeover?.active()||busy||!!state.bonus||!!demo;}
function canOpenHold(){
 return !staleSave&&mayPlay()&&!busy&&!demo&&!state.bonus&&!state.pending&&!state.pendingFree&&!holdPending(state.hold)&&!takeover?.active();
}
function recoverHold(){
 if(staleSave||!mayPlay())return null;
 const settled=finishHold(state);if(!settled)return null;
 state.hold=settled.hold;state.balance=settled.balance;history(settled.entry);save();
 return settled.entry;
}
function addHoldGrid(host,board,selected,onSelect){
 const grid=tag('div',undefined,'hold-picks');grid.setAttribute('role','group');
 grid.setAttribute('aria-label',onSelect?'Choose one symbol to hold':'Hold Ticket final symbols');host.append(grid);
 board.forEach((n,i)=>{
  const sym=SYMBOLS[n],label=sym.name+' · row '+(Math.floor(i/5)+1)+', reel '+(i%5+1);
  const tile=tag(onSelect?'button':'figure');const pic=image(art(sym.id),onSelect?'':label);tile.append(pic);
  if(onSelect){tile.type='button';tile.setAttribute('aria-label',label);tile.setAttribute('aria-pressed',String(selected===i));tile.onclick=()=>onSelect(i,grid);}
  if(selected===i){tile.dataset.held='';if(!onSelect)pic.alt+=', held';}
  grid.append(tile);
 });
 return grid;
}
function holdTicketMenu(){
 if(!canOpenHold()||!state.hold?.ticket)return;
 state.hold=openHold(state.hold);save();
 const t=state.hold.ticket,c=open('Hold Ticket · choose one tile');
 c.append(tag('p','No credits spent. This ticket uses the '+format(t.stake)+'-credit stake it was earned at. Keep one tile; the other fourteen spin once. Only a base shape pays here.'));
 let selected=t.pick;
 const pickedText=i=>SYMBOLS[t.first[i]].name+' held. Ready to respin the other fourteen.';
 addHoldGrid(c,t.first,selected,(i,grid)=>{
  if(!canOpenHold())return;
  const choice=chooseHold(state.hold,t.id,i);if(!choice)return;
  state.hold=choice;save();
  if(staleSave)return;
  selected=i;[...grid.children].forEach((tile,j)=>{
   tile.toggleAttribute('data-held',i===j);tile.setAttribute('aria-pressed',String(i===j));
  });
  prompt.textContent=pickedText(i);
  confirm.disabled=false;sfx.play('select');
 });
 const prompt=tag('p',selected===null?'Select a tile.':pickedText(selected));prompt.setAttribute('aria-live','polite');c.append(prompt);
 const actions=tag('div',undefined,'dialog-actions');c.append(actions);
 const confirm=addButton(actions,'Keep tile & respin',()=>{
  if(!canOpenHold()||selected===null)return;
  const next=commitHold(state.hold,t.id,selected);if(!next)return;
  confirm.disabled=true;state.hold=next;save();
  const entry=recoverHold();if(!entry)return;
  render();
  if(positive(entry.gross)){sfx.play('win');mascot('That one stayed. Look what came back with it!','idle','point');}
  else {sfx.play('select');mascot('I saw it stay. The rest went off and did NOTHING.','idle','idle');}
  const final=open('Hold Ticket · settled');
  const review=addHoldGrid(final,entry.result.board,entry.result.held);
  for(const i of entry.result.pattern?.cells??[])review.children[i].dataset.match='';
  final.append(tag('p',(entry.result.pattern?.name??'No paying shape')+' · Returned '+format(entry.gross)+' · Spent 0'));
  final.append(tag('p','The cabinet’s Honey Run and your ordinary reels are unchanged.'));
  addButton(final,'Back to the cabinet',()=>$('#modal').close()).focus();
 });
 confirm.disabled=selected===null;
 addButton(actions,'Save ticket for later',()=>$('#modal').close());
}
function workshopMenu(){
 const c=open('Behind the cabinet');
 if(state.workshop.notice?.length){state.workshop={...state.workshop,notice:[]};save();render();}
 if(sandbox&&state.last?.practiceReceipt)addButton(c,'Practice receipts',workshopPracticeMenu);
 c.append(tag('p','The brass panel swings open. Fit one part at a time. The first part is cheap; the new blueprints do more on particular boards. None alters the draw.'));
 section(c,'Pressure chamber',format(state.workshop.pressure)+' banked Pawprints. Every '+PRESSURE+' charges one optional spin with a Wild already on the board. Charged Spin uses the current stake. Free Spins use their own trail.');
 const lock=workshopLocked(),grid=tag('div',undefined,'workshop-parts');c.append(grid);
 const replay=latestWorkshopReceipt();
 for(const [id,p] of Object.entries(PARTS)){
  const available=unlocked(state.workshop,id),row=tag('article',undefined,'workshop-part'),level=state.workshop.levels[id],price=priceFor(state.workshop,id),live=state.workshop.equipped===id;
  row.append(image(art(p.art)),tag('h3',p.name),tag('small',!available?'BLUEPRINT LOCKED':live?'INSTALLED · LEVEL '+format(level):positive(level)?'LEVEL '+format(level)+' · READY TO FIT':'NOT BUILT'));
  row.append(tag('p',available?p.detail:p.requirement));
  if(!available){grid.append(row);continue;}
  const controls=tag('div',undefined,'dialog-actions');row.append(controls);
  const buy=addButton(controls,(positive(level)?'Upgrade':'Build and fit')+' · '+format(price),()=>workshopQuote(id));buy.setAttribute('aria-label',(positive(level)?'Upgrade ':'Build and fit ')+p.name+' · '+format(price));buy.disabled=lock||compare(state.balance,price)<0;
  if(positive(level)&&!live){
   const fit=addButton(controls,'Fit part',()=>{if(workshopLocked())return;state.workshop={...state.workshop,equipped:id};save();workshopMenu();});fit.setAttribute('aria-label','Fit '+p.name);fit.disabled=lock;
  }
  if(replay){
   const preview=addButton(controls,'Compare on last board',()=>showWorkshopComparison(id,positive(level)?level:1));
   preview.setAttribute('aria-label','Compare '+p.name+' on last board');
  }
  grid.append(row);
 }
 if(state.workshop.equipped)addButton(c,'Return to stock parts',()=>{if(workshopLocked())return;state.workshop={...state.workshop,equipped:null};save();workshopMenu();}).disabled=lock;
 if(replay)addButton(c,'Compare stock on last board',()=>showWorkshopComparison(null,0));
}
function workshopQuote(id){
 if(workshopLocked()||!unlocked(state.workshop,id))return;
 const c=open(PARTS[id].name+' · build quote'),max=maxBuild(state.workshop,id,state.balance);
 c.append(tag('p','Levels you buy are added together at their individual prices. The quote fits this part and does not change the draw.'));
 c.append(tag('p','You can buy up to '+format(max)+' '+(compare(max,1)===0?'level':'levels')+'.'));
 addButton(c,'Back to the latch',workshopMenu);
 if(!positive(max))return;
 const quote=count=>{
  const value=quoteBuild(state.workshop,id,state.balance,count);if(!value)return;
  const dlg=open(PARTS[id].name+' · confirm');
  dlg.append(tag('p','Level '+exact(value.from)+' → '+exact(value.to)));
  dlg.append(tag('p','Exact total: '+exact(value.price)+' Bear Bucks.', 'workshop-exact'));
  const status=tag('p');status.setAttribute('aria-live','polite');
  addButton(dlg,'Confirm and fit',()=>{
   if(workshopLocked())return;
   const purchase=buyQuoted(state.workshop,state.balance,value);
   if(!purchase){status.textContent='The level or available credits changed. Open a fresh quote.';return;}
   Object.assign(state,purchase);save();render();workshopMenu();
  });
  addButton(dlg,'Back to quote',()=>workshopQuote(id));dlg.append(status);
 };
 quantityField(c,{label:'Levels to buy',id:'part-quantity',value:1,onSubmit:quote,check:n=>compare(n,max)>0?'That exceeds the quoted maximum.':''});
 addButton(c,'Quote maximum · '+format(max),()=>quote(max));
}
function showWorkshopComparison(id,level){
 const receipt=latestWorkshopReceipt(),view=comparePart(receipt,state.workshop,id,level);
 const c=open('Compare last paid board');addButton(c,'Back to the latch',workshopMenu);
 if(!view){c.append(tag('p','No comparable paid board yet.'));return;}
 if(receipt.practiceReceipt)c.append(tag('p','Practice fixture only. No payout or save changes.'));
 c.append(tag('p','Same tiles, stake and Honey Run. No reroll, debit or payout. A prospective part is shown at its quoted level.'));
 const grid=tag('div',undefined,'log-review');grid.setAttribute('aria-label','Last paid board');
 for(const i of receipt.board){const symbol=SYMBOLS[i];if(symbol)grid.append(image(art(symbol.id),symbol.name));}
 c.append(grid);
 const t=table(['Part','Exact return','Honey earned']);
 row(t,[receipt.part?PARTS[receipt.part]?.name??'Saved part':'Stock at the time',exact(view.previous.gross),exact(view.previous.honey)]);
 row(t,[id?PARTS[id].name+' · level '+format(level):'Stock preview',exact(view.estimate.gross),exact(view.estimate.honey)]);c.append(t);
}
function puzzleMenu(n){
 const rounds=[['vertical','Tree Climb','See those three black cubs? Up, up, UP!'],['arrow','Paw Point','That one got two sides. Pointy at top!'],['full','GRIZZLY GRAND','Look at ALL the bears. All the same!']];
 const [id,name,hint]=rounds[n],gridData=sampleBoards[id],r=scores(gridData,10);
 const c=open('Pattern school · '+(n+1)+' of '+rounds.length);
 c.append(tag('p','Pick the highest shape that pays on this board. No stake, prizes, or odds changes.'));
 const grid=tag('div',undefined,'log-review puzzle-board');c.append(grid);
 const pics=gridData.map(i=>image(art(SYMBOLS[i].id),SYMBOLS[i].name));grid.append(...pics);
 const msg=tag('p','Which shape pays?');msg.setAttribute('aria-live','polite');
 const choices=tag('div',undefined,'dialog-actions dev-controls');c.append(msg,choices);
 const next=addButton(c,n===rounds.length-1?'Done':'Next board',()=>n===rounds.length-1?$('#modal').close():puzzleMenu(n+1));next.hidden=true;
 for(const answer of ['Tree Climb','Paw Point','GRIZZLY GRAND','Honey Ring']){
  addButton(choices,answer,()=>{
   if(answer!==name){msg.textContent='Not that shape. Button says: “'+hint+'”';return;}
   for(const i of r.pattern.cells)pics[i].classList.add('match');
   msg.textContent='Correct! '+name+' · '+r.pattern.mult+'×'+(r.grand?' plus the separate board award.':'.');
   for(const b of choices.children)b.disabled=true;next.hidden=false;next.focus();
  });
 }
}
async function boot(){
 if(!mayPlay()){drawBoard(state.board??startBoard);render();return;}
 if(state.pending&&state.stage==='paid'){settlePaid(state.pending);}
 if(state.pendingFree&&state.bonus)settleFreeSnapshot(true);
 if(state.bonus?.left===0)await closeBonus({show:false});
 recoverHold();
 if(state.bonus){state.bonus.paused=true;mode('FREE SPINS PAUSED');say('paused','doze');save();}
 if(state.last){settlement(state.last.kind==='bonus'?'LAST BONUS':state.last.pattern?.name?.toUpperCase()??'LAST SPIN',state.last.gross??null,state.last.stake??0,state.last.honeyBroke?'Honey Run ended · back to 1×':state.last.honeyExtra?'Honey Run +'+format(state.last.honeyExtra):'');}
 drawBoard(state.board??startBoard);showReplay(state.last?.kind==='paid'?state.last:null);render();takeover?.boot();
 if(takeover?.occupying())return;
 if(!state.bonus&&compare(state.balance,state.stake)<0){see('short',{detail:'Balance too low for selected stake.'});say('lowBalance');}
 else if(!state.bonus&&denCallback(state.takeover)&&!state.takeover.recalled){
  const k=denCallback(state.takeover),line=pickWords(DEFENSE_WORDS[k],state.mind.spoken);
  state.takeover.recalled=true;noteBeat('voice',k,line);mascot(line,'idle');save();
 }
 else if(!state.bonus&&state.mind.seen){
  const k=state.mind.lastOffer;see('return',{detail:'Player came back.'});say(k==='fed'?'backFed':k==='refuse'?'backNo':k==='later'?'backLater':'back');
 }
}
setup();drawBoard(state.board??startBoard);render();
let returnedFromCache=false;
const dropWriter=claimWriter(navigator.locks,lease=>{
 saveLease=lease;
 if(mayPlay()){
  state=restore();state.mind??=makeMind(Date.now());state.den??=readDen();state.workshop??=readWorkshop();
  if(state.honey&&state.honeyPrompt&&!state.mind.seen){state.mind.waiting=true;state.mind.lastOffer='pending';state.mind.goal='honey';}
 }
 void boot();
});
window.addEventListener('pagehide',e=>{returnedFromCache=e.persisted;saveLease='read-only';dropWriter();});
window.addEventListener('pageshow',e=>{if(e.persisted&&returnedFromCache)location.reload();});
