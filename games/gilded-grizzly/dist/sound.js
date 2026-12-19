const PREF_KEY='gilded-grizzly-sound-v1';
const EFFECTS=['select','start','reel','stop','count','loss','net-down','climb','win','scatter','extend','big','grand','bonus-end','feed'];
const finite=(v,f)=>typeof v==='number'&&Number.isFinite(v)?v:f;
const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
export function readAudioPrefs(raw){
 try{const v=JSON.parse(raw);return{enabled:typeof v?.enabled==='boolean'?v.enabled:true,volume:bound(finite(v?.volume,.62),0,1)};}
 catch{return{enabled:true,volume:.62};}
}
export class CabinetAudio {
 constructor(status=()=>{}){
  this.report=status;this.context=null;this.master=null;this.buffers=new Map();this.raw=new Map();this.sources=new Set();this.error=false;
  try{this.prefs=readAudioPrefs(localStorage.getItem(PREF_KEY));}catch{this.prefs=readAudioPrefs(null);}
  if(this.prefs.enabled)this.prefetch();
 }
 prefetch(){
  if(this.raw.size)return;
  for(const e of EFFECTS)this.raw.set(e,fetch('./assets/sfx/'+e+'.mp3')
    .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
    .catch(()=>null));
 }
 async unlock(){
  if(!this.prefs.enabled||this.error)return false;
  this.prefetch();
  if(!this.context){
   const Engine=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!Engine){this.error=true;this.report({state:'unavailable'});return false;}
   try{
    this.context=new Engine({latencyHint:'interactive'});this.master=this.context.createGain();
    this.master.gain.value=this.prefs.volume;this.master.connect(this.context.destination);
   }catch{this.error=true;this.report({state:'unavailable'});return false;}
  }
  try{if(this.context.state!=='running')await this.context.resume();}
  catch{return false;}
  this.report({state:this.context.state});
  return this.context.state==='running';
 }
 set(enabled,volume=this.prefs.volume){
  this.prefs={enabled:!!enabled,volume:bound(finite(volume,.62),0,1)};
  try{localStorage.setItem(PREF_KEY,JSON.stringify(this.prefs));}catch{}
  if(this.master&&this.context){
   this.master.gain.setTargetAtTime(this.prefs.enabled?this.prefs.volume:0,this.context.currentTime,.015);
  }
  if(!this.prefs.enabled){
   for(const s of this.sources)s.stop();
  }else this.prefetch();
 }
 async load(e){
  if(!this.buffers.has(e)){
   this.buffers.set(e,(async()=>{
    try{const b=await this.raw.get(e);return b?await this.context.decodeAudioData(b.slice(0)):null;}catch{return null;}
   })());
  }
  return this.buffers.get(e);
 }
 play(e,{gain=1,rate=1,pan=0,maxDelay=450}={}){
  const gestureTime=performance.now();
  const handle={ended:false,node:null,mix:null,stop:()=>{
   if(handle.ended)return;handle.ended=true;
   if(handle.node&&this.context){const t=this.context.currentTime;try{handle.mix.gain.setTargetAtTime(0,t,.022);handle.node.stop(t+.08);}catch{}}
  }};
  if(!EFFECTS.includes(e)||!this.prefs.enabled||!this.prefs.volume||this.error)return handle;
  this.sources.add(handle);
  void (async()=>{
   if(!await this.unlock()){this.sources.delete(handle);return;}
   const b=await this.load(e);
   if(!b||handle.ended||!this.prefs.enabled||performance.now()-gestureTime>maxDelay){this.sources.delete(handle);return;}
   const ctx=this.context;
   const n=ctx.createBufferSource(),g=ctx.createGain();
   handle.node=n;handle.mix=g;n.buffer=b;n.playbackRate.value=bound(rate,.65,1.5);g.gain.value=bound(gain,0,1.25);n.connect(g);
   if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=bound(pan,-1,1);g.connect(p);p.connect(this.master);}
   else g.connect(this.master);
   n.onended=()=>{handle.ended=true;this.sources.delete(handle);};
   n.start();
   this.report({state:ctx.state,cue:e});
  })();
  return handle;
 }
}
