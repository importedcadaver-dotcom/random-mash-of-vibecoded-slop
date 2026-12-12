import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PERIPHERAL} from '../dist/button-peripheral.js';
import {DEN_LIFE} from '../dist/button-den-life.js';
import {DEFENSE_WORDS} from '../dist/button-receipts.js';
import {recordWords,pickWords} from '../dist/spoken.js';
const source=['play.js','den.js','takeover-ui.js','button-receipts.js','button-peripheral.js','button-conversation.js'].map(name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8').replace(/export const PERIPHERAL=Object.freeze\(\{[\s\S]*?\}\);/,'')).join('\n');
test('all V9–V20 addition pools are reachable and rotate meaningful fresh text',()=>{
 const all=[];
 for(const [label,bank] of Object.entries({peripheral:PERIPHERAL,den:DEN_LIFE,defense:DEFENSE_WORDS})){
  for(const [key,lines] of Object.entries(bank)){
   const drivenByMissCount=/^miss[1-3]$/.test(key)&&label==='defense'&&source.includes("'miss'+s.rolls");
   assert.ok(drivenByMissCount||source.includes("'"+key+"'"),label+': no caller for '+key);
   assert.ok(lines.length>=2,label+': tiny authored pool '+key);
   assert.equal(new Set(lines).size,lines.length,label+': duplicate line in '+key);
   let seen=[];
   for(let i=0;i<lines.length;i++){
    const candidate=pickWords(lines,seen);
    assert.ok(candidate.trim()&&candidate.length<=160, label+': invalid caption '+key);
    assert.ok(!seen.some(([line])=>line===candidate),label+': early repeat in '+key);
    seen=recordWords(seen,candidate);
   }
   all.push(...lines);
  }
 }
 assert.equal(new Set(all).size,345);
});
