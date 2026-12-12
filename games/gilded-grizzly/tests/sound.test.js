import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {readAudioPrefs} from '../dist/sound.js';
test('Audio preference defaults, mute and volume survive serialization',()=>{
 assert.deepEqual(readAudioPrefs(null),{enabled:true,volume:.62});
 assert.deepEqual(readAudioPrefs(JSON.stringify({enabled:false,volume:.1})),{enabled:false,volume:.1});
 assert.deepEqual(readAudioPrefs('not json'),{enabled:true,volume:.62});
});
test('Audio preference volume is safely bounded',()=>{
 assert.deepEqual(readAudioPrefs('{"enabled":false,"volume":15}'),{enabled:false,volume:1});
 assert.deepEqual(readAudioPrefs('{"enabled":true,"volume":-3}'),{enabled:true,volume:0});
});
test('Sound kit includes the original controls, reels, losses, and award cues',()=>{
 for(const e of ['select','start','reel','stop','count','loss','net-down','climb','win','scatter','extend','big','grand','bonus-end','feed'])
  assert.ok(statSync(new URL('../dist/assets/sfx/'+e+'.mp3',import.meta.url)).size>1024,e);
});
test('The entire cabinet skin uses generated raster files',()=>{
 for(const e of ['corner','crest','spin','paw','honey','sprigs','button-habitat','plate-brown','plate-polar','plate-black','plate-panda','plate-honey','plate-forest'])
  assert.ok(statSync(new URL('../dist/assets/hardware/'+e+'.webp',import.meta.url)).size>1024,e);
});
