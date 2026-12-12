export const ITEMS=Object.freeze({
 puff:{name:'Button’s red vape',art:'vape'},honey:{name:'Honey jar',art:'jar'},
 water:{name:'Water bottle',art:'water'},milk:{name:'Milk bottle',art:'milk'},
 cone:{name:'Pinecone',art:'cone'},blanket:{name:'Blanket and pillow',art:'bed'},
 meat:{name:'Salmon bite',art:'salmon'},stone:{name:'Flat creek stone',art:'stone'}
});
export const GUESTS=Object.freeze({cub:'Visiting creek cub',adult:'Visiting adult bear'});
const bounded=(n,limit)=>Number.isSafeInteger(n)&&n>0?Math.min(n,limit):0;
const oneOf=(value,options,fallback)=>options.includes(value)?value:fallback;
const RESOLUTIONS=['show','wait','share','separate','move','back','admit','leaveHidden'];
const TIMEOUTS=Object.freeze({ask:30000,tug:9500,hidden:22000});
const ACTIVE=Object.keys(TIMEOUTS);
const phaseOf=(phase,guarded)=>({phase,guarded,remaining:TIMEOUTS[phase]});
export const DRY_CORNER_MS=12000;
export const FEATURED_VISIT_DELAY=12*60*1000;
export const FEATURED_VISIT_COOLDOWN=20*60*1000;

export function readDen(d,now=0){
 const parse=n=>bounded(n,Number.MAX_SAFE_INTEGER);
 const visits=parse(d?.visits), guestUntil=parse(d?.guestUntil);
 const phase=oneOf(d?.creek?.phase,ACTIVE,null);
 const remaining=d?.creek?.remaining;
 const creek=phase?{...phaseOf(phase,d?.creek?.guarded===true),remaining:Number.isFinite(remaining)&&remaining>0?Math.min(Math.ceil(remaining),TIMEOUTS[phase]):TIMEOUTS[phase]}:null;
 return {cone:oneOf(d?.cone,['mat','rolled'],'shelf'),
 blanket:oneOf(d?.blanket,['nest','drying'],'shelf'),
 fold:oneOf(d?.fold,['wrong','damp'],'good'),
 dryLeft:d?.blanket==='drying'&&d?.fold==='damp'?(bounded(d.dryLeft,DRY_CORNER_MS)||DRY_CORNER_MS):0,
 bottle:oneOf(d?.bottle,['mat','tipped'],'shelf'),
 drinks:bounded(d?.drinks,1000000),
 stone:phase==='hidden'?'behindBedding':oneOf(d?.stone,['shelf','mat','nest','behindBedding'],null),stoneTurn:d?.stoneTurn===true,
 layout:d?.layout===3?3:0,visits,cubVisits:d?.cubVisits==null?Math.ceil(visits/2):parse(d.cubVisits),
 guest:creek?'cub':(d?.guest==='cub'||d?.guest==='adult')&&guestUntil>now?d.guest:null,
 guestUntil,guestAt:parse(d?.guestAt),sits:parse(d?.sits),
 seat:oneOf(d?.seat,['by','close','aside'],null),quietVisits:d?.quietVisits!==false,creek,
 featureCooldown:bounded(d?.featureCooldown,FEATURED_VISIT_COOLDOWN),
 creekMemory:oneOf(d?.creekMemory,RESOLUTIONS,null)};
}
export function invite(d,now){
 if(d.creek||d.guest&&d.guestUntil>now)return d;
 const guest=d.visits%2===0?'cub':'adult';
 return {...d,guest,guestUntil:now+52000,guestAt:now,visits:d.visits+1,
  cubVisits:d.cubVisits+(guest==='cub'?1:0),stone:guest==='cub'&&!d.stone?'mat':d.stone};
}
export function placeItems(d,id){
 switch(id){case 'cone':case 'stone':case 'blanket':return d[id];case 'water':return d.bottle;default:return 'shelf';}
}
export function nudge(d,id){
 if(id==='cone')return {...d,cone:d.cone==='shelf'?'mat':'shelf',layout:0};
 if(id==='stone'&&d.stone&&d.stone!=='behindBedding')return {...d,stone:d.stone==='shelf'?'mat':d.stone==='mat'?'nest':'shelf',layout:0};
 if(id==='blanket'){
  if(d.stone==='behindBedding'&&!creekActive(d))return {...d,stone:'nest',layout:0};
  if(d.blanket==='drying'&&d.dryLeft>0)return d;
  if(d.fold==='damp')return {...d,blanket:'drying',dryLeft:DRY_CORNER_MS};
  if(d.fold==='wrong')return {...d,fold:'good'};
  if(d.blanket==='drying')return nestBlanket(d);
  return {...d,blanket:d.blanket==='nest'?'shelf':'nest',fold:d.blanket==='nest'?'good':'wrong'};
 }
 if(id==='water'&&d.bottle==='tipped')return {...d,bottle:'mat'};
 return d;
}
export function finishDrink(d){
 if(d.bottle==='tipped')return d;
 const drinks=Math.min(1000000,d.drinks+1);
 const tipped=drinks%3===0&&d.bottle==='mat';
 return {...d,drinks,bottle:tipped?'tipped':'mat',layout:tipped?0:d.layout,
  fold:tipped&&d.blanket==='nest'?'damp':d.fold};
}
export function finishRoll(d){return d.cone==='mat'?{...d,cone:'rolled',layout:0}:d;}
export function nestBlanket(d){return d.fold==='damp'?d:{...d,blanket:'nest',fold:'good',dryLeft:0};}
export function advanceDryCorner(d,elapsed){
 if(d.blanket!=='drying'||d.fold!=='damp'||!d.dryLeft||!Number.isFinite(elapsed)||elapsed<=0)return d;
 const left=Math.max(0,d.dryLeft-Math.min(1500,Math.floor(elapsed)));
 return {...d,dryLeft:left,fold:left?'damp':'good'};
}
export function lineThree(d){
 if(!d.stone||d.stone==='behindBedding'||d.layout===3)return d;
 return {...d,cone:'mat',stone:'mat',bottle:'mat',layout:3};
}
export function sitPlace(d,choice){
 if(!['by','close','aside',null].includes(choice))return d;
 return {...d,seat:choice,sits:d.sits+(d.seat===null&&choice!==null?1:0)};
}
export function visitorDue(d,lastTouch,now){
 return d.quietVisits&&!d.guest&&now-lastTouch>22000&&now-d.guestAt>90000;
}
export const creekActive=d=>Boolean(d?.creek&&ACTIVE.includes(d.creek.phase));
export function shouldOfferCreek(d,{elapsed,featured}) {
 return !featured&&d.quietVisits&&!d.featureCooldown&&elapsed>=FEATURED_VISIT_DELAY&&d.guest==='cub'&&d.cubVisits>=2&&!!d.stone&&!creekActive(d);
}
export function introduceCreek(d,practice=false){
 if(creekActive(d)||(!practice&&(d.guest!=='cub'||!d.stone)))return d;
 const hidden=d.stone==='behindBedding';
 return {...d,guest:'cub',stone:d.stone??'nest',featureCooldown:practice?d.featureCooldown:FEATURED_VISIT_COOLDOWN,creek:phaseOf(hidden?'hidden':'ask',practice||d.stone==='nest')};
}
export function creekChoice(d,choice,now){
 if(!creekActive(d))return d;
 const {phase,guarded}=d.creek;
 if(phase==='hidden'){
  if(choice==='admit')return {...d,creek:null,creekMemory:'admit',stone:'mat',stoneTurn:!d.stoneTurn,guestUntil:now+14000};
  if(choice==='leaveHidden')return {...d,creek:null,creekMemory:'leaveHidden',guestUntil:now+8000};
  return d;
 }
 if(phase==='ask'){
  if(choice==='hide')return {...d,blanket:'nest',creek:phaseOf('hidden',guarded),stone:'behindBedding',layout:0};
  if(choice==='touch'&&guarded)return {...d,creek:phaseOf('tug',guarded)};
  if(!['show','wait','touch'].includes(choice))return d;
  const outcome=choice==='touch'?'share':choice;
  return {...d,creek:null,creekMemory:outcome,stoneTurn:outcome==='wait'?d.stoneTurn:!d.stoneTurn,guestUntil:now+14000};
 }
 const at={separate:'nest',move:'shelf',back:'mat'}[choice];
 if(!at)return d;
 return {...d,creek:null,creekMemory:choice,stone:at,layout:0,guestUntil:now+8000};
}

// Advance only with time actually granted by the foreground scheduler.
export function advanceCreek(d,elapsed,now){
 if(!creekActive(d)||!Number.isFinite(elapsed)||elapsed<1)return d;
 const {phase,remaining}=d.creek;
 const next=remaining-Math.floor(elapsed);
 if(next>0)return {...d,creek:{...d.creek,remaining:next}};
 return creekChoice(d,({ask:'wait',tug:'back',hidden:'leaveHidden'})[phase],now);
}

export function advanceCreekCooldown(d,elapsed){
 if(!d.featureCooldown||!Number.isFinite(elapsed)||elapsed<1)return d;
 return {...d,featureCooldown:Math.max(0,d.featureCooldown-Math.floor(elapsed))};
}
