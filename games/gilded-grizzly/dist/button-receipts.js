const kinds=new Set(['offer','voice','den','prop']);
const clean=(v,n)=>typeof v==='string'?v.replace(/[\r\n\t]/g,' ').slice(0,n):'';
export function readBeats(value){
 return Array.isArray(value)?value.filter(x=>x&&kinds.has(x.kind)&&Number.isSafeInteger(x.at)&&x.at>=0)
 .slice(-20).map(x=>({kind:x.kind,at:x.at,trigger:clean(x.trigger,45),text:clean(x.text,190)})):[];
}
export function addBeat(value,kind,trigger,text,at){
 const rows=readBeats(value);
 if(!kinds.has(kind)||!Number.isSafeInteger(at)||at<0)return rows;
 const next={kind,at,trigger:clean(trigger,45),text:clean(text,190)};
 if(!next.text&&!next.trigger)return rows;
 return [...rows,next].slice(-20);
}
export function denCallback(takeover){
 if(takeover?.phase!=='closed')return null;
 return takeover.outcome==='lost'?'denCameBack':takeover.outcome==='won'?'denKept':null;
}
export const DEFENSE_WORDS=Object.freeze({
 invite:['He said MOVE. But it’s my spot.','He put his paw right ON the good bit.','That’s my blanket. Ask him why he’s on it!','Don’t get up. He’s coming in.'],
 start:['Stay. Don’t go over there.','Can you get some honey? I gotta stay HERE.','I said no and he didn’t go. Can you stay?','Spin it. I’m not done here.'],
 miss1:['He put his foot on it.','He’s on the edge now. Look at his PAW!','Not yet? Okay. I can stay here.'],
 miss2:['Stop PUSHING! That’s mine!','I pulled it and he pulled back. Harder.','Don’t take your paw off the thing. I need you.'],
 miss3:['I’m still here. I can— Don’t step on me!','That’s the last bit I got. Hurry?','I moved a LITTLE. I didn’t say he could have it.'],
 rescue:['You got it? Give me, please.','Honey? Yes! Right here. I can lick it.','Little bit. My mouth’s all dry.','Please put it by my paw. I don’t want to go over there.'],
 won:['Go. …He went? I get here again.','He’s outside. My corner’s still here.','That’s enough. I just want my blanket now.','Can you put the end back under my chin?'],
 lost:['I didn’t GIVE it to him.','He’s on it. The whole thing.','I can still see my blanket from here. I don’t want to.','No. I’m just sitting by the root right now.'],
 sit:['Don’t look. …Sit here though.','You can be HERE. Not where he is.','I’ve got the little pillow. You can have some.','I’m not cold. Just don’t move yet.'],
 reclaim:['Can you move it back? The good corner.','He left a dent. I can put my head here anyway.','Back goes the corner. All the way in.'],
 denCameBack:['It’s my spot again. I push the blanket in farther now.','I’m over here now. I don’t wanna go back under the root.','I still got the pillow. He didn’t get that.'],
 denKept:['I got this bit, remember? You brought the honey.','You can sit on the dry part. You stayed.','I shoved my blanket over here. Nobody gets the end.']
});
