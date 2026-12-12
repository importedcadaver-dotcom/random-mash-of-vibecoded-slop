export const MAX_LINES=1024;
export function restoreWords(value){
 if(!Array.isArray(value))return [];
 return value.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&x[0].length<=160&&Number.isInteger(x[1])&&x[1]>0)
   .slice(-MAX_LINES).map(([text,count])=>[text,Math.min(count,1e6)]);
}
export function pickWords(options,spoken){
 if(!Array.isArray(options)||!options.length)return '';
 const known=new Map(spoken??[]),fresh=options.find(x=>!known.has(x));
 if(fresh)return fresh;
 const candidates=new Set(options);
 let lowest=Infinity,answer=options[0];
 // Entries are oldest-first. Once a pool is used up, prefer the least-used, oldest entry.
 for(const [line,uses] of known)if(candidates.has(line)&&uses<lowest){lowest=uses;answer=line;}
 return answer;
}
export function recordWords(words,line){
 if(typeof line!=='string'||!line||line.length>160)return words;
 const old=words.find(x=>x[0]===line),rest=words.filter(x=>x[0]!==line);
 return [...rest,[line,Math.min(1e6,(old?.[1]??0)+1)]].slice(-MAX_LINES);
}
