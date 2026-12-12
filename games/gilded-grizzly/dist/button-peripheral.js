// Dialogue only: this module never receives an unrevealed board or writes the ledger.
import {pickWords} from './spoken.js';
import {compare} from './wide-number.js';

const pool=(value)=>Object.freeze(value.split('|'));
export const PERIPHERAL=Object.freeze({
start:pool(`I'm looking. Don't tell me yet.|Can I see past your paw? ...There.|Hang on, my nose was pointed the other way.|I was gonna blink. I'll do it after.|My chin goes right HERE for this bit.|Go on. I got my cone out of the way.|Make the clunky sound again. I like that part.|I'm looking at the little squares, not the numbers.|I'm still chewing. I can watch and chew.|Do I have to move my head? Oh. You moved.`),
watching:pool(`I hear the creek from this side.|I'm not asleep. My chin just goes there.|My ears got cold first. Not my paws.|I can see the cabinet between my toes.|You know where my good corner is. Right?|I'm gonna look from down here for a bit.|I was watching YOU. Now I'm watching that.|There's room right here if you want it.|My cone keeps wanting to roll just a LITTLE.|Wait. I can hear my bottle moving.|I moved my paw. Still wanna sit there?|That side of my pillow isn't warm yet.`),
visibleFish:pool(`Fish on that side. That's where I was looking.|Ooh, the fish got his whole tail in there.|Do I gotta wait till it's real fish to lick it?|That fish can see me looking at him. Maybe.|There! Silver bit. By your paw.|I want the fish that's NOT stuck in a square.`),
visibleBear:pool(`Is that a little one? Lemme see the ears.|That bear looks like he would move MY pillow.|See the patch by the nose? I noticed first.|I think I saw somebody like that. Not sure.|Can he sit with us? No, in the little bit there.|He’s looking off to the side. What did HE see?`),
visibleHoney:pool(`It's got that shiny bit I like.|OOOOH. That's not getting on my paw, is it?|The honey square looks fatter than the jar.|You point at it. No, the sticky-looking one.|I know that's a picture. I can still LOOK.`),
visiblePot:pool(`One pot. I can see that one now.|There's a pot in the part that stopped.|That one got a lid. It better not be stuck.|A pot! The other squares are still going.|Can you put a real jar that close to my nose?`),
visibleWild:pool(`That's the dark paw. Not the little gold one.|I see the dark paw! What’s beside it?|Black paw there. I got a paw over HERE.|That paw's not mine. I didn't put it there.|There’s the dark paw. My nose almost missed it.`),
visiblePaw:pool(`Little gold foot! Mine doesn't do that.|That's the paw that goes in the row up there.|Can you see its toes? I see its toes.|Footprint!! It’s not the dark one.`),
visibleClover:pool(`Look at the little green leaves.|Green one. Right in the part I can see.|That’s got a stem! I don't want to chew it.|See that green speck there? It stopped.`),
visibleOther:pool(`I saw that one stop. The others are still going.|I can see THIS bit. Move your paw a little.|It stopped by the side where I got my chin.|Oh! That bit got quiet first.`),
blank:pool(`I watched the whole thing and it did nothing.|Oh. It finished already?|No clink at the end. I heard the little one in the middle.|I think I'll put my chin down for that one.|Where'd the fish go? Under all those ones.|Nope. That's just the squares sitting there.`),
partial:pool(`It put SOME back. You left with more before.|Little clink. Not the big one.|Did it give back that bit and keep the other bit?|That’s less, isn't it? I was looking.|It came back a little. That's not the same as lots.`),
even:pool(`That looks how it looked before.|You got your bit back. See? Right there.|It didn't get bigger. Didn't get littler either.|Same pile again. My cone moved more than that.`),
profit:pool(`Okay, that did something! I saw ’em line up.|It put MORE back. Scoot over, I want to see.|Hear that? Bigger clink. I picked my head UP.|Those fit. I can put my paw down now.|The shiny bit went up! I was watching its side.`),
big:pool(`I was gonna lay DOWN. Wait! Look at that!|Is the noise coming out both sides?!|A whole LOT. It's still going. Look!|My ears went UP. Did you see the number go?`),
tap:pool(`Hey. I can see you when you do that.|That was my shoulder, not the shelf.|Hello to your paw. Where's the rest of you?|You can sit over HERE. I moved a little.|What? I was looking at the stripy one.|You touched the fuzzy bit. No, the OTHER fuzzy bit.`),
tapAgain:pool(`I LOOKED already. Did you miss it?|What? Again? I got the same ears.|You can just sit. You don't gotta do that.|I'm turned around NOW. Look at my face.|I felt the first one too, y'know.`),
tapHoney:pool(`I got my eyes on the jar. You can see my face after.|Hey, I'm looking over HERE. The jar side.|Did you mean my shoulder or the honey?`),
vape:pool(`It's the red one. I know where I put it.|Hey! My red thing. I wasn't done looking at it.|Can you see it from there? I got it right here.|You didn't move the red thing behind the bottle, did you?|I'm gonna keep this by me a little bit longer.|It's mine. You can look at the side of it.`),
shelfVape:pool(`I wanted THAT one. The red. The bottle's too cold.|Gimme the shelf one. Yes! The one by the jar.|It fits in the little gap. Don't put it with the cone.|Oh there it is. I could see the red part.|I wanna put it back the SAME way after.|You found my thing before I came over there.`),
vapeAfter:pool(`I put it on the shelf again. Don't push it back too far.|There. Now I can look at the reels.|I was holding it. You can poke me NOW.|No, leave it there. I know that's where it is.|It's on that side. I didn't put it with the cold bottle.`),
vapeHeld:pool(`The red thing. I've GOT it. What did you want?|Don't lift my paw while it's in there!|Wait. I can see your nose through that little cloud.|No, that's not the bottle. I got my RED one.|Other side if you're gonna poke me. This paw’s full.|I heard you. Lemme put my thing back first.`),
vapeMundane:pool(`My little red one's by the bottle. See it?|The reel went clunk and I thought that was my thing falling.|I left it on the side that doesn't drip.|There's the jar and there's the red one. I can see both from here.|No more cloud right now. I wanna see the fish.|I'm looking at the squares. The red one's fine up there.`),
vapeHoney:pool(`I thought I wanted the red one. Wait—honey FIRST.|Put it by the shelf. I need this paw for the sticky bit.|Don't let my red one roll. I can get the jar if you hold still.|I put it down. Now can I see the honey part?`),
cloverBreak:pool(`Leaves gave us a drop. The shiny strip still went out.|That's honey there. Not credits. Look, the glow stopped.|I saw the jar go up and the little bar go down. Both!`),
tapBusy:pool(`Wait, I got something right here.|Not yet. I need both these paws.|Don't poke me right THERE when I'm holding it.|I can't look at you and at this bit both.`),
skip:pool(`Oh. You're doing the next one. Leave the jar there.|I waited. Now it's making the spin sound again.|We didn't open it that time. I saw.|Are we doing squares instead? Move a little.|I'll look at the reel too. Jar can stay by me.|…Okay. I'm gonna put my chin back down.`),
refuse:pool(`I heard you. Don't put it AWAY though.|No honey. Hmph. I can sit here anyway.|Okay. I wasn't asking for the bottle.|That's a NO. I heard it that time.|Fine! Keep the lid on. I'll look at the fish.`),
later:pool(`How much later? Like when the squares stop?|Wait. Okay. Don't move the jar while I wait.|Later means not yet. I know. I'm just LOOKING.|Okay. You can leave it by my paw till then.|I'll put my chin here. That's me waiting.`),
waitFirst:pool(`The jar's still there. Can we do that bit now?|I got my paw out again. See?|If you're opening it, I'm THIS close.|Are you still looking at the squares?`),
waitAgain:pool(`You did say later. I'm still waiting here.|Is this later? It looks the same from down here.|I'm not pushing the lid. Just touching it.|The waiting bit is taking lots of time.`),
acceptLater:pool(`Oh! It IS later. Don't tip it past me.|You left it there like I asked. Lemme lick.|I was waiting on THIS side. See why?|I thought later was never. It's NOT!`),
acceptAfterNo:pool(`No before. Yes NOW? Give it here then.|You changed it! I heard yes this time.|Oh. I put my paw down because you said no. It's back up.|I wasn't looking at it. I am NOW.`),
sip:pool(`Let me tip it. Not all the way!|Cold right in my nose. How'd it get up there?|I had to swallow first. What'd you say?|Keep it right here instead of the far bit.|I'm getting the sticky out of my mouth.|Wait. One little bit more.`),
milk:pool(`Hold the bottom. Yep, that bit.|The white dot's on my NOSE. I can see it.|It went glug when I put it down. Hear it?|No, not water. The white one I had.|Cold at first and then soft in my mouth.|Lemme finish this side before you look.`),
meat:pool(`That was the skin bit. I want the other bit too.|Mm. I needed a bigger chew for that.|It's not going in the jar. It's MY bite.|Fish with no lights under it. I can eat this one.|Wait a bit. I still got some by my back teeth.|You can have the little piece that fell. NOT that one.`),
bedGuard:pool(`Don't! My paw's on the warm part.|No, I was using the corner. I'm still USING it.|If you want the flat part it's over there.|It got warm where my chin was.|Move the pillow if you need to. Wait—no, not that either.`),
bedSet:pool(`I want the bit on the inside where it folds.|That goes underneath. Yeah. Like THAT.|Can you sit till this corner gets warm?|Oh. You left a little bit for my paw.`),
sit:pool(`You can sit close. Don't sit on the crease.|Put your paw here. No, I want mine next to it.|I can hear you move even with my eyes shut.|You always go there. I thought you would.|That's the dry little bit. I saved most of it.|Don't talk for one second. ...Good. You can now.`),
coneDown:pool(`There it goes. It leans funny when it rolls.|Try the little slope. I got my paw ready.|It hit my toe! Did you tell it to do that?|No, that far is enough. Lemme catch up.`),
stoneDown:pool(`Wait! Stripe up, stripe UP.|It makes a different sound from the cone.|Here I can see the light bit by the edge.|Don't put it where the water goes.`),
stoneUp:pool(`Now I gotta stand up to look at the stripe.|That's where you won't step on it. I like that bit.|Closer to the front. I want to see the pointy end.`),
cubReturn:pool(`Wait. That's the one who gave me the stripey rock.|She came back! ...Is she looking at my shelf?|You can see where I put it. See, I kept it.|If you come over, watch out for my cone. It's right there.`),
bulkSmall:pool(`One… two! That one's on my paw.|Two paws and a little left over?|Oh! Another lick? I didn't finish the first bit.`),
bulkLarge:pool(`One, two, three… and the rest is lots.|It's getting on the other paw now.|Don't wipe the drippy one! I can get it.`),
bulkOverflow:pool(`THAT IS LOTS. Look down the side of it!|Don't shut it. My nose is still in there!|I counted three and it kept GOING.|Hey… check the back. Did I miss a bit?`),
});

export function spokenGroup(key,m,extra=[]){
 const pool=PERIPHERAL[key]??[];
 if(!pool.length)return '';
 // Alternate fresh authored and legacy candidates, never prioritizing old repeats.
 const older=extra.filter(x=>typeof x==='string'&&x);
 const recent=m.spoken??[];
 const preferLegacy=(m.seen??0)%3===0;
 return pickWords(preferLegacy?[...older,...pool]:[...pool,...older],recent);
}
export const reelVoiceKey=(seen=[])=>seen.includes('pot')?'visiblePot':seen.includes('wild')?'visibleWild':seen.includes('paw')?'visiblePaw':seen.includes('supercomb')||seen.includes('comb')?'visibleHoney':seen.includes('supersalmon')||seen.includes('fish')||seen.includes('salmon')?'visibleFish':seen.includes('clover')?'visibleClover':seen.some(id=>['br','brc','po','poc','bl','blc','pa','pac'].includes(id))?'visibleBear':'visibleOther';
export function returnVoiceKey(result,large=false){
 if(large&&compare(result.gross??0,0)>0)return 'big';
 if(compare(result.gross??0,0)===0)return 'blank';
 const net=compare(result.gross,result.stake);
 return net<0?'partial':net===0?'even':'profit';
}
export function readOffer(v,pending=false){
 if(!v||!Number.isSafeInteger(v.id)||v.id<0||!['none','pending','skip','refuse','later','feed'].includes(v.kind))
  return {id:pending?1:0,kind:pending?'pending':'none',asked:pending,lastAnswer:''};
 return {id:v.id,kind:v.kind,asked:v.asked===true,lastAnswer:['skip','refuse','later','feed'].includes(v.lastAnswer)?v.lastAnswer:''};
}
export function reconcileOffer(prev,{prompt=false,mindAnswer='',hasHoney=true}={}){
 if(!hasHoney)return readOffer();
 const current=readOffer(prev,prompt);
 if(!prompt&&['pending','later'].includes(current.kind))return {...current,kind:'none',asked:false};
 if(!prev&&prompt&&mindAnswer==='later')return {...current,kind:'later',asked:true,lastAnswer:'later'};
 if(prompt&&!['pending','later'].includes(current.kind))return {...current,id:current.id+1,kind:'pending',asked:false};
 return current;
}
export function advanceOffer(prev,event){
 const v=readOffer(prev);
 if(event==='earn')return ['pending','later'].includes(v.kind)?v:{...v,id:v.id+1,kind:'pending',asked:false};
 if(event==='ask')return v.kind==='pending'?{...v,asked:true}:v;
 if(event==='spin')return v.kind==='pending'?{...v,kind:v.asked?'skip':'none',asked:false,lastAnswer:v.asked?'skip':v.lastAnswer}:v;
 if(event==='feed')return {...v,kind:'feed',asked:false,lastAnswer:'feed'};
 if((event==='refuse'||event==='later')&&['pending','later'].includes(v.kind))return {...v,kind:event,asked:true,lastAnswer:event};
 return v;
}
export function tapResponse(prev,now,active=false){
 const count=prev&&now-prev.at<=3000?prev.count+1:1;
 return {next:{at:now,count},key:count>=3?'':active?'tapBusy':count===2?'tapAgain':null};
}
// A regular round gets at most one incidental caption. Special results remain events.
export function voicePace(value){return ['quiet','normal','chatty'].includes(value)?value:'normal';}
export function roundVoicePhase(n,pace='normal'){
 const modes={quiet:['none','none','settled','none','none','none'],normal:['none','start','settled','turn','none','settled'],chatty:['settled','start','settled','turn','start','settled']};
 return modes[voicePace(pace)][Math.max(0,Number(n)||0)%6];
}
