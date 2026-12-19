import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../dist/play.js',import.meta.url),'utf8');
test('a committed paid draw cannot be replaced by another input after presentation failure',()=>{
 const spin=source.slice(source.indexOf('async function spin(useCharge'),source.indexOf('const BONUS_WORDS'));
 assert.match(spin,/busy\|\|state.pending\|\|state.pendingFree/);
 assert.match(source,/\$\('#spin'\)\.disabled=busy\|\|!!state.pending\|\|!!state.pendingFree/);
 assert.match(spin,/catch\(error\)\{[\s\S]*?const committed=state.pending;[\s\S]*?settlePaid\(committed\)/);
});
