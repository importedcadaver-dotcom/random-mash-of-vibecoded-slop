const P=(pose,ms)=>({pose,ms});
const W=['walk0','walk1','walk2','walk1'];
const walk=()=>[...W,...W].map(i=>P(i,93));
export const MOTIONS=Object.freeze({
 peek:[P('playhide',740),P('playpeek',175),P('playhide',175),P('playpeek',1300)],
 toy:[P('toyroll',300),P('playtoy',270),P('toyroll',210),P('playtoy',1150)],
 munch:[P('lickpaw',530),P('clearpaw',260),P('lickpaw',360),P('clearpaw',650)],
 bedding:[...walk(),P(null,470),P('carry',660),P('drowse',310),P('bed',500)],
 water:[P('snuffle',220),P('water',1400)],
 milk:[P('snuffle',220),P('milk',1700)],
 meat:[P('snuffle',300),P('meat',1400)],
 puff:[P('snuffle',230),P('vapor',1200)],
 tap:[P('snuffle',260),P('wary',220),P('idle',230)],
 // Preserve Button's actual painted frames. Motion direction and weight transfer
 // live separately from image identity; all endpoints have a reduced-motion still.
 'cautious-tilt':[P('idle',160),P('playpeek',420),P('idle',210)],
 'peek-root':[P('walk0',210),P('playpeek',390),P('idle',230)],
 'impatient-paw':[P('point',220),P('clearpaw',360),P('idle',170)],
 'hold-close':[P('playtoy',510),P('playtoy',260)],
 'turn-listening':[P('walk2',170),P('loss',260),P('playpeek',375)],
 'lean-close':[P('idle',160),P('drowse',470),P('drowse',250)],
 'plant-paws':[P('walk1',105),P('walk0',240),P('wary',525)],
 'curl-listening':[P('drowse',200),P('bed',400),P('bed',300)]
});
export const CHARACTER_BEATS=Object.freeze({
 'cautious-tilt':'tilt','peek-root':'peek','impatient-paw':'paw','hold-close':'hold',
 'turn-listening':'turn','lean-close':'lean','plant-paws':'plant','curl-listening':'curl'
});
export const poseFor=Object.freeze({sniff:'snuffle',belly:'snuffle',nap:'bed',huffy:'loss',wave:'idle',peek:'idle',hide:'playhide',bow:'wary',yawn:'drowse',lick:'lickpaw',blanket:'drowse',pinecone:'playtoy'});
export const STAGE_POSES=['idle','wary','loss','honey','point','climb','blink','walk0','walk1','walk2','snuffle','drowse','water','milk','meat','carry','bed','vapor','playhide','playpeek','playtoy','toyroll','lickpaw','clearpaw'];
export function stage({image,stage,cloud,bear,reduced=false}){
 let timer=null,step=0,current='idle',run=0;
 function pose(next){
  if(!next){image.style.visibility='hidden';current='away';image.dataset.pose='away';return;}
  image.style.visibility='';current=next;
  if(image.dataset.pose!==next){image.dataset.pose=next;image.src=bear(next);}
 }
 function clearMotion(){delete stage.dataset.move;delete stage.dataset.characterBeat;cloud.hidden=true;}
 function stop(){run++;clearTimeout(timer);timer=null;clearMotion();if(current==='away')pose('idle');}
 function play(name,onEnd=()=>{}){
  stop();const seq=MOTIONS[name],ticket=run;step=0;
  if(!seq)return;
  if(reduced){pose(seq.at(-1).pose);onEnd();return;}
  if(CHARACTER_BEATS[name])stage.dataset.characterBeat=CHARACTER_BEATS[name];
  const advance=()=>{
   if(ticket!==run)return;
   if(step===seq.length){timer=null;clearMotion();onEnd();return;}
   const f=seq[step];const i=step++;
   if(name==='bedding'&&i===0)stage.dataset.move='left';
   if(name==='bedding'&&i===8)delete stage.dataset.move;
   if(name==='bedding'&&f.pose==='carry')stage.dataset.move='back';
   if(name==='bedding'&&f.pose==='drowse')delete stage.dataset.move;
   if(['milk','water','meat','munch'].includes(name))stage.dataset.move=name==='meat'||name==='munch'?'chew':'sip';
   if(name==='puff'&&f.pose==='vapor'){cloud.hidden=true;void cloud.offsetWidth;cloud.hidden=false;}
   pose(f.pose);timer=setTimeout(advance,f.ms);
  };
  advance();
 }
 return {pose,play,stop,busy:()=>timer!==null,current:()=>current,blink(){
  if(reduced||timer!==null||current!=='idle')return;
  const ticket=run;pose('blink');
  timer=setTimeout(()=>{timer=null;if(ticket===run&&current==='blink')pose('idle');},140);
 }};
}
