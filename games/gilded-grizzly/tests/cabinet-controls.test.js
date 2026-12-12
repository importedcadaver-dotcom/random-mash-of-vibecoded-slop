import test from 'node:test';
import assert from 'node:assert/strict';
import {columnSlots,makeReelBrakes,readCeremony,settlementTone} from '../dist/cabinet-controls.js';
test('brakes reveal only the respective fixed column and ignore duplicate stops',()=>{
 const board=Array.from({length:15},(_,i)=>i);
 const result=[], trace=[];
 const brakes=makeReelBrakes(board,(c,entries,revealed)=>{entries.forEach(([i,v])=>result[i]=v);trace.push(revealed);});
 assert.deepEqual(columnSlots(2),[2,7,12]);assert.deepEqual(columnSlots(-1),[]);
 assert.equal(brakes.early(4),true);assert.equal(brakes.early(4),false);
 assert.equal(brakes.done,false);board[0]=500;
 for(const c of [2,0,1,3])assert.equal(brakes.early(c),true);
 assert.equal(brakes.done,true);assert.equal(result[0],0);
 assert.deepEqual(result,Array.from({length:15},(_,i)=>i));
 assert.deepEqual(trace[2],[4,2,0]);
});
test('ordinary result classes respect net and exact numbers',()=>{
 assert.deepEqual([0,3,5,10].map(r=>settlementTone(r,5)),['blank','return','even','profit']);
 assert.equal(settlementTone('9999999999999999999999999','9999999999999999999999999'),'even');
 assert.equal(readCeremony({getItem:()=>null}),false);
 assert.equal(readCeremony({getItem:()=>'true'}),true);
 assert.equal(readCeremony({getItem(){throw Error('blocked');}}),false);
});
test('paw rail highlights the next extension step without changing strip counts',async()=>{
 const {pawProgress}=await import('../dist/cabinet-controls.js');
 assert.deepEqual(pawProgress(6),Array(6).fill('filled').concat('next'));
 assert.deepEqual(pawProgress(4),Array(4).fill('filled').concat(['next','idle','idle']));
 assert.ok(pawProgress(-1).every(x=>x==='idle'));
});
