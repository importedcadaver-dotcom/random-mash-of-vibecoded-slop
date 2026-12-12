// Exact fixed point for the cabinet economy. Safe-sized results remain numbers for old saves;
// larger amounts are canonical decimal strings, not floating-point values or BigInts in JSON.
const SCALE=1000000n, SAFE=100000000000000n;
const limitedSyntax=/^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i;
function units(value){
 if(typeof value==='number'){
  if(!Number.isFinite(value))throw new TypeError('Not a finite quantity');
  if(Math.abs(value)<1e8)return BigInt(Math.round(value*1e6));
 }
 if(typeof value!=='number'&&typeof value!=='string'&&typeof value!=='bigint')throw new TypeError('Not a decimal');
 const raw=String(value);
 const m=limitedSyntax.exec(raw);
 if(!m||raw.length>200000)throw new TypeError('Not a decimal');
 const fraction=m[3]??'',e=Number(m[4]??0);
 if(!Number.isSafeInteger(e)||Math.abs(e)>200000)throw new RangeError('Decimal exponent out of range');
 const shift=6+e-fraction.length;
 let whole=BigInt(m[2]+fraction);
 if(shift>=0)whole*=10n**BigInt(shift);
 else if(shift<-(m[2].length+fraction.length+1))whole=0n;
 else{
  const divisor=10n**BigInt(-shift);
  whole=(whole+divisor/2n)/divisor;
 }
 return m[1]==='-'?-whole:whole;
}
const absUnits=n=>n<0n?-n:n;
function decimalFromUnits(v){
 const u=absUnits(v),frac=(u%SCALE).toString().padStart(6,'0').replace(/0+$/,'');
 return (v<0n?'-':'')+(u/SCALE)+(frac?'.'+frac:'');
}
const pack=u=>absUnits(u)<=SAFE?Number(u)/1e6:decimalFromUnits(u);
function nearest(n,d){
 if(d<=0n)throw new RangeError('Invalid denominator');
 if(n<0n)return -((-n+(d-1n)/2n)/d);
 return (n+d/2n)/d;
}
const quick=(a,b)=>typeof a==='number'&&typeof b==='number'&&Math.abs(a)+Math.abs(b)<1e7;
export const exact=v=>decimalFromUnits(units(v));
export const valid=v=>{try{units(v);return true;}catch{return false;}};
export const compare=(a,b)=>quick(a,b)?(a<b?-1:a>b?1:0):((a,b)=>a===b?0:a>b?1:-1)(units(a),units(b));
export const add=(a,b)=>quick(a,b)?a+b:pack(units(a)+units(b));
export const sub=(a,b)=>quick(a,b)?a-b:pack(units(a)-units(b));
export function mul(a,b){
 if(typeof a==='number'&&typeof b==='number'&&Math.abs(a*b)<1e7)return a*b;
 return pack(nearest(units(a)*units(b),SCALE));
}
export function ratio(a,numerator,denominator){
 if(!Number.isSafeInteger(numerator)||!Number.isSafeInteger(denominator)||denominator<=0)throw new RangeError('Ratio requires small integer components');
 return pack(nearest(units(a)*BigInt(numerator),BigInt(denominator)));
}
export const minimum=(a,b)=>compare(a,b)<=0?a:b;
export const positive=v=>compare(v??0,0)>0;
export const normalize=v=>pack(units(v));
export const whole=v=>pack((units(v)/SCALE)*SCALE);
export const isWhole=v=>units(v)%SCALE===0n;
export const roundMoney=v=>typeof v==='number'&&Math.abs(v)<1e7?Math.round((v+Number.EPSILON)*100)/100:pack(nearest(units(v),10000n)*10000n);
export const isWide=v=>typeof v==='string'&&exact(v).split('.')[0].replace('-','').length>=15;
export function inputWhole(raw,{zero=false}={}){
 raw=String(raw).trim().replaceAll(',','').replaceAll('_','');
 // Bound free-form pasted input, not the in-game ledger or multiplier.
 if(!/^\d+(?:e\+?\d{1,4})?$/i.test(raw)||raw.length>4096)return null;
 try{
  const value=normalize(raw);
  if(!isWhole(value)||(!zero&&!positive(value)))return null;
  return value;
 }catch{return null;}
}
const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
export function pretty(v=0){
 v=roundMoney(v??0);
 const plain=exact(v),negative=plain.startsWith('-'),raw=negative?plain.slice(1):plain;
 const [a,b]=raw.split('.');
 if(a.length>15){
  const significant=a.slice(1,5).replace(/0+$/,'');
  return (negative?'−':'')+a[0]+(significant?'.'+significant:'')+'e+'+(a.length-1);
 }
 if(typeof v==='number')return fmt.format(v);
 return (negative?'−':'')+a.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(b?'.'+b:'');
}
