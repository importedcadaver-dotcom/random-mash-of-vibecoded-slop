import {add,sub,roundMoney} from './wide-number.js';
// Side activities and last-30 log records only. No wallet or random source.
export const KEEPSAKES=Object.freeze({
 tap:{name:'Paw hello',pose:'wary',hint:'Tap Button himself.'},
 peek:{name:'You found him',pose:'playhide',hint:'Play peekaboo with Button.'},
 toy:{name:'His pinecone',pose:'playtoy',hint:'Roll him a pinecone.'},
 tuck:{name:'Blanket fort',pose:'bed',hint:'Tuck Button in.'},
 honey:{name:'Sticky paw',pose:'lickpaw',hint:'Feed Button one saved drop.'}
});
export function addKeepsake(lodge,id){
 if(!Object.hasOwn(KEEPSAKES,id)||lodge.includes(id))return lodge;
 return [...lodge,id];
}
export function tapMoment(pose,lossStreak){
 if(['yawn','nap','blanket'].includes(pose))return 'tapSleep';
 if(lossStreak>=2||pose==='huffy')return 'tapMad';
 return 'tap';
}
export function summarize(rows){
 let won=0,spent=0;for(const row of rows){won=add(won,row.gross);spent=add(spent,row.spent);}
 return {won,spent,net:roundMoney(sub(won,spent))};
}
export const FAMILY_NOTES=[
 ['br','brc','Button knows this one. “Got my ears!”'],
 ['po','poc','“That white bear got snow on its WHOLE butt!”'],
 ['bl','blc','“Ooh. Little black ears! I got brown ones.”'],
 ['pa','pac','“Panda baby got two black eyes. Mine just sleepy.”']
];
