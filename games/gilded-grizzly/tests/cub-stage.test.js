import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { stage, CHARACTER_BEATS, MOTIONS, STAGE_POSES } from '../dist/cub-stage.js';

const fake=opts=>{
  const image={style:{},dataset:{}}, den={dataset:{}}, cloud={hidden:true};
  return {image,den,cloud,actor:stage({image,stage:den,cloud,bear:p=>'button-'+p,...opts})};
};

test('eight named beats use original extant poses and have a reduced-motion endpoint',()=>{
  assert.equal(Object.keys(CHARACTER_BEATS).length,8);
  assert.equal(new Set(Object.values(CHARACTER_BEATS)).size,8);
  for (const name of Object.keys(CHARACTER_BEATS)){
    const seq=MOTIONS[name];
    assert.ok(seq.length>=2);
    for(const {pose,ms} of seq){
      assert.ok(STAGE_POSES.includes(pose));
      assert.ok(existsSync(new URL('../dist/assets/button-'+pose+'.webp',import.meta.url)));
      assert.ok(ms>0);
    }
    const {actor,image,den}=fake({reduced:true});
    let ended=0;
    actor.play(name,()=>ended++);
    assert.equal(ended,1);
    assert.equal(actor.busy(),false);
    assert.equal(image.dataset.pose,seq.at(-1).pose);
    assert.equal(den.dataset.characterBeat,undefined);
  }
});

test('three grounded reactions can interrupt in succession without hanging stage cues', async()=>{
  const {actor,image,den,cloud}=fake();
  let abandoned=0,complete=0;
  actor.play('hold-close',()=>abandoned++);
  assert.equal(den.dataset.characterBeat,'hold');
  actor.play('turn-listening',()=>abandoned++);
  assert.equal(den.dataset.characterBeat,'turn');
  actor.play('curl-listening',()=>abandoned++);
  assert.equal(den.dataset.characterBeat,'curl');
  actor.stop();
  assert.equal(actor.busy(),false);
  assert.equal(den.dataset.characterBeat,undefined);
  assert.equal(cloud.hidden,true);
  actor.play('cautious-tilt',()=>complete++);
  await new Promise(r=>setTimeout(r,1000));
  assert.equal(abandoned,0);
  assert.equal(complete,1);
  assert.equal(den.dataset.characterBeat,undefined);
  assert.equal(image.dataset.pose,'idle');
});
