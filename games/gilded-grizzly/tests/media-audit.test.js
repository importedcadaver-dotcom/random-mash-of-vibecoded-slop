import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYMBOLS } from '../dist/engine.js';
import { ITEMS,GUESTS } from '../dist/den.js';
import { PARTS } from '../dist/workshop.js';
import { KEEPSAKES } from '../dist/lodge.js';
import { STAGE_POSES, MOTIONS, CHARACTER_BEATS, poseFor } from '../dist/cub-stage.js';
import { stageFor } from '../dist/button-scenes.js';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const read=(p)=>readFileSync(join(root,p),'utf8');
function tree(p){return readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?tree(join(p,d.name)):[join(p,d.name)]);}
function assertWebp(p){
 const b=readFileSync(p);
 assert.ok(b.length>20,relative(root,p));
 assert.equal(b.toString('ascii',0,4),'RIFF',relative(root,p));
 assert.equal(b.toString('ascii',8,12),'WEBP',relative(root,p));
 assert.ok(['VP8 ','VP8L','VP8X'].includes(b.toString('ascii',12,16)),relative(root,p));
}
test('all literal local site media and document dependencies resolve',()=>{
 const refs=new Map();
 for(const source of tree(root).filter(p=>/\.(html|css|js)$/.test(p))){
  const contents=readFileSync(source,'utf8');
  const matches=source.endsWith('.html')
    ? [...contents.matchAll(/(?:src|href)=["'](\.[^"'#?\s]+)(?:[?#][^"']*)?["']/g)]
    : source.endsWith('.css')
      ? [...contents.matchAll(/url\(["']?(\.[^"'#?\s)]+)(?:[?#][^"')]+)?["']?\)/g)]
      : [...contents.matchAll(/["'](\.\/assets\/[^"'#?\s]+\.(?:webp|mp3|png))["']/g)];
  for(const [,ref] of matches){
   const path=resolve(dirname(source),ref.endsWith('/')?ref+'index.html':ref);
   if(!refs.has(path))refs.set(path,relative(root,source));
  }
 }
 assert.ok(refs.size>=30);
 for(const [path,source] of refs) {
   assert.doesNotThrow(()=>readFileSync(path),`${source}: ${relative(root,path)}`);
   if(path.endsWith('.webp')) assertWebp(path);
 }
});

test('all runtime sprite tables and stored asset files contain valid media headers',()=>{
 const spritePaths=[
  ...SYMBOLS.map(s=>s.id),
  ...Object.values(ITEMS).map(item=>'den/'+item.art),
  ...Object.keys(GUESTS).map(id=>'den/guest-'+id),
  ...Object.values(PARTS).map(p=>p.art),
  ...Object.values(KEEPSAKES).map(k=>'button-'+k.pose),
  ...STAGE_POSES.map(p=>'button-'+p),
 ];
 for(const sprite of new Set(spritePaths)) assertWebp(join(root,'assets',sprite+'.webp'));
 const files=tree(join(root,'assets'));
 const clips=files.filter(p=>p.endsWith('.mp3'));
 assert.equal(clips.length,15);
 for(const path of files.filter(p=>p.endsWith('.webp')))assertWebp(path);
 for(const path of clips){
  const b=readFileSync(path);
  assert.ok(b.length>128&&(b.toString('ascii',0,3)==='ID3'||(b[0]===255&&(b[1]&224)===224)),relative(root,path));
 }
});

test('each character beat is wired at a reachable event, has CSS keyframes and an art-backed end state',()=>{
 const css=read('button-motion.css'), js=read('play.js');
 for(const [action,cue] of Object.entries(CHARACTER_BEATS)){
   assert.ok(js.includes(`'${action}'`),`no call site for ${action}`);
   assert.ok(css.includes(`[data-character-beat=${cue}]`),`missing selector for ${action}`);
   assert.ok(css.includes(`@keyframes bear-${cue} `),`missing keyframes for ${action}`);
 }
 for(const [action,frames] of Object.entries(MOTIONS)){
   assert.ok(frames.length>0);
   assert.ok(frames.at(-1).pose,`blank endpoint in ${action}`);
   for(const step of frames) assert.ok(step.pose===null||STAGE_POSES.includes(step.pose),`${action}: ${step.pose}`);
 }
 for(const key of [...Object.values(poseFor),...Object.values(stageFor)])assert.ok(STAGE_POSES.includes(key),key);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
