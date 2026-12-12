import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=n=>readFileSync(new URL('../dist/'+n,import.meta.url),'utf8');
test('the brass refit styles existing controls, den, guide and reduced-motion but creates no new play surface',()=>{
 const html=get('index.html'),css=get('honeyworks-refit.css');
 assert.ok(html.includes('honeyworks-refit.css'));
 assert.equal([...html.matchAll(/id="spin"/g)].length,1);
 for(const k of ['.den-defense','.workshop-part','.reel-brakes','.cabinet-label','prefers-reduced-motion'])assert.ok(css.includes(k),k);
 assert.match(css,/@media\(min-width:950px\) and \(max-height:1020px\)/);
 const game=get('play.js');
 assert.match(game,/dataset.honeyPipe=positive\(gross\?\?0\)\?'return':'rest'/);
 assert.match(game,/dataset.honeyPipe='rolling'/);
});
