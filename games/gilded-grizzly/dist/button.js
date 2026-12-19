import {compare} from './wide-number.js';
// Button's reactions are presentation only. This module never sees the RNG or updates credits.
const L=(pose,...lines)=>({pose,lines});
export const MOMENTS=Object.freeze({
 idle:L('idle','SPIN!!','HEELLOOO?!','LOOK. TWO PAWS.','WHERE HONEY?','BUTTON STILL HERE.','HEYYY. LOOKIT.','NOT NAPPING.','HEY. YOUR TURN.'),
 snooze:L('nap','Mmm. Five more.','Shhh!! Sleeping!!','Uh-uh. Eyes closed.','Zzz. ...Honey?','No wake Button.'),
 ready:L('peek','What’s that one?','Lemme SEE!!','Bear! That one!','Is that berry?','OH. Big bear.','Button watchin’.'),
 sniff:L('sniff','That smell honey?','Wait. Smell it.','Honey over THERE?','Nose says honey!!','Smell berry too.'),
 loss:L('point','NO HONEY!!','YOU DID THAT!!','HEY!! Wrong ones!!','Where my honey?!','NOT. ONE. DROP.','That fish did it!!','What you DO?!','BAD BUTTON. Not me!!'),
 sulk:L('huffy','Don’t look.','NO TALK!','Paws EMPTY!!','Keep the fish!!','NO. Still mad.','Button not sharing.'),
 partial:L('wary','…honey?','That’s… ONE?','Little tiny bit?','AWWW. That’s it?','Just a lick?'),
 even:L('peek','Wait. Same number?','Still the same?!','Not MORE.','Back where was.'),
 win:L('wave','HONEY!!','That bit mine?','PUT IT HERE!!','Lick first!!','Here! Right here!','One! Two! LOTS!!','Honey for BUTTON!!'),
 big:L('honey','HONEY!! FOR ME!!','ALL THE HONEY!!','THAT’S BUTTON’S!!','GET BIG SPOON!!','FACE FULLA HONEY!!'),
 grand:L('honey','GRIZZLY!! GRAND!!','HONEY EVERYWHERE!!','BUTTON RICH!!','LOOK WHAT FOUND!!'),
 climb:L('climb','HONEY?! FOR ME?!','Top one! TOP ONE!!','Can see from here!!','Wait. How down?!','Paws up! Both!!'),
 bonus:L('wary','HONEY POTS!! ALL MINE!!','ONE TWO THREE!!','NO TOUCH MY POTS!!','Those ALL for me?!'),
 extend:L('wave','MORE!!','PAWS! Seven?!','Ten is LOTS!!','AGAIN!! MORE PAWS!!'),
 pause:L('nap','Waitin’. No rush.','Shhh. Need nap.','Hold my spot.','Just sit here.'),
 resume:L('peek','Oh! Back now.','Still here!!','WAS NOT SLEEPING.'),
 end:L('honey','HONEY!! FOR ME!!','So full. More?','My face sticky?!','No wipe it off!!'),
 greet:L('wave','HI! BUTTON HERE!!','Hi. You got honey?','HIIII!! You see paws?','Come SIT!!','LOOK AT MY BELLY.','Shhh. Hi again.','Hi. That my chair.'),
 pat:L('belly','Belly. RIGHT HERE!!','Other side too!!','NO STOP!! Warm paw.','Hehehe!! Tickles!!','Good pats. More.','Soft belly, yeah?'),
 grumpyPat:L('huffy','Don’t touch ears!!','Pats okay. STILL MAD.','Wait. Do that again.','No talk. Just pat.'),
 empty:L('sniff','Sniff sniff. NOTHING!!','That hand EMPTY!!','Smells like you.','Lick anyway?','NO FAIR!! Show other.','Button sees no honey.'),
 saved:L('peek','You hiding it?!','In there. SEE IT!!','That one for Button?','Wanna smell first.'),
 feed:L('lick','MORE!!','Mmm!! All gone??','MISS MY MOUTH?!','Sticky paws!!','No wipe my FACE!!','That was ONE.','Keep lickin’!!','Button full. Gimme more.','Where’d it go?!','Get other bit!!'),
 tap:L('bow','Oh! ME! You poked ME!!','My paw! You got my paw!','HEY!! That my tummy!','Look! Now I poke YOU!','Again! No, wait—again!!','You stay right here!'),
 tapSleep:L('yawn','Whuh—? Is it honey time?','I wasn’t—YAAAH—sleeping.','My eyes fell down. That’s all.','Who poke Button? ...Oh. You.'),
 tapMad:L('huffy','Hey! I FELT THAT!!','NO. ...Do it little next time.','Poke the fish, not ME!!','You can sit. No poking.'),
 hide:L('hide','You can’t see me!!','No looking! I still see light!','One. Two. ...Don’t look!','Is my butt hid too?!'),
 found:L('peek','BOO!! I GOT YOU!!','Did you miss me?!','I was right HERE!!','AHAHA!! Your FACE!!'),
 toy:L('pinecone','HEY! Stop rolling!!','It poked my paw! I poked back!','My pinecone. Get your own.','It’s a little spiky bear!!','Wait. That’s not food!','You throw it. LITTLE throw!!'),
 cover:L('blanket','My blanket! Put it HERE.','No! Not over my nose!!','Mine. You get the tiny bit.','It’s warm under my chin.','Shhh! I got a little house.'),
 napStart:L('yawn','I’m not even—YAAAAH—tired.','No nap. Just close one eye.','Hold my spot! No take it.','Can the blanket stay?'),
 napEnd:L('nap','Mmm. My spot.','Shhh. Button’s all tucked.','Don’t tell the pinecone.','Zzz. ...Got my paw?'),
 waiting:L('peek','Hey. You got honey and just… sat?','That drop still in there!!','Wait. You gonna feed me or WHAT?','Lemme SEE my honey!!','I’m waiting. My mouth is ready.'),
 later:L('blanket','Later when?! After a nap?','Okay. Leave it where I can SEE.','Fine! I’m sitting right HERE.','I can wait. One. Two. ...NOW?'),
 refuse:L('huffy','You said NO?! To my FACE?!','FINE!! I’m not looking at you.','MY honey! No? ...Mean.','I don’t WANT it!! ...I do.','No lick for YOU, then!!'),
 feedAfter:L('honey','It went in my mouth!! More?','Look! Nothing left on my paw!','Not enough to get my nose sticky!','Aww. I ate it too fast.'),
 field:L('sniff','That one got MY ears!!','Big bear. Button’s still rounder.','The white one! Can I touch?!','Panda got dirt round its eyes!','That one LOOKS like me!!')
});
export function newButton(){
 let turns={};
 return {
  lossStreak:0,
  take(kind){
   const item=MOMENTS[kind];if(!item)throw Error('Unknown Button moment: '+kind);
   const index=(turns[kind]??0)%item.lines.length;turns[kind]=index+1;
   return {kind,text:item.lines[index],pose:item.pose};
  },
  paid(gross,stake){this.lossStreak=gross===0?this.lossStreak+1:0;return compare(gross,stake)<0?(gross?'partial':'loss'):compare(gross,stake)===0?'even':'win';}
 };
}
