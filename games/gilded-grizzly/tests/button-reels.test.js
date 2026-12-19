import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {SPIN_WORDS,reelLine} from '../dist/button-reels.js';
import {PREFERENCES,makeMind} from '../dist/button-mind.js';
import {recordWords} from '../dist/spoken.js';
import {SYMBOLS} from '../dist/engine.js';
test('Button’s favorite things remain in exact approved order',()=>{
 assert.deepEqual(PREFERENCES,['Honey','Vape','The player','Gambling','Money','Sleep','Mama','Sibling','Other foods']);
});
test('333+ different routine spin lines, including each actually visible symbol',()=>{
 assert.ok(new Set(Object.values(SPIN_WORDS).flat()).size>=333);
 for(const s of SYMBOLS){assert.ok(SPIN_WORDS[s.id].length>=10);assert.ok(statSync(new URL('../dist/assets/'+s.id+'.webp',import.meta.url)).size>1400);}
});
test('intermediate commentary never sees a tile outside the provided revealed set',()=>{
 const m={...makeMind(),seen:1};const first=reelLine('turn',m,['berry','pac'],'berry');
 assert.ok(SPIN_WORDS.berry.includes(first));
 const second=reelLine('turn',{...m,spoken:recordWords([],first)},['berry','pac'],'berry');
 assert.ok(SPIN_WORDS.berry.includes(second));assert.notEqual(first,second);
});
