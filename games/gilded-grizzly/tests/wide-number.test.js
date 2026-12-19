import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add,sub,inputWhole,exact,pretty,compare,roundMoney,ratio,whole,isWhole,valid} from '../dist/wide-number.js';
import {applyHoney,afterPaid,serveHoney,multiplier} from '../dist/honey-boost.js';
import {paidSpin,makeBonus,freeSpin,illustrative,initial} from '../dist/engine.js';
import {summarize} from '../dist/lodge.js';

test('exact deposit and spend preserve units after JSON save beyond Number range',()=>{
 const huge=inputWhole('1e400'),delta='137.08';
 const save=JSON.parse(JSON.stringify({wallet:add(huge,delta)}));
 assert.equal(exact(sub(save.wallet,huge)),delta);
 assert.equal(compare(save.wallet,huge),1);
 assert.equal(pretty(save.wallet),'1e+400');
 assert.equal(exact(roundMoney('100000000000000000000000000001.005')),'100000000000000000000000000001.01');
});
test('huge honey feeds are genuinely uncapped and keep the last decimal through settlement',()=>{
 const honey='100000000000000000000000003',s=serveHoney({honey,fed:2,honeyPips:7},honey);
 assert.equal(s.honey,0);
 assert.equal(exact(s.fed),'100000000000000000000000005');
 assert.equal(exact(multiplier(s.honeyPips)),'25000000000000000000000003.5');
 const r=applyHoney({pay:17.5,gross:17.5,stake:5},s.honeyPips);
 assert.equal(exact(r.gross),'437500000000000000000000061.25');
 assert.equal(afterPaid(r,s.honeyPips,14).paidStreak,15);
});
test('custom stake, huge pattern, jackpots, bonus, and transcript totals stay exact',()=>{
 const stake='100000000000000000001',s={...initial(),stake};
 const r=paidSpin(s,Math.random,illustrative.vertical,-1);
 assert.equal(exact(r.gross),'70000000000000000000.7');
 assert.deepEqual(afterPaid(r,8,1),{honeyPips:8,paidStreak:2,broke:false});
 const j=paidSpin(s,Math.random,illustrative.loss,0);
 assert.equal(exact(j.meter),'5000125000000000000050');
 const free=freeSpin(makeBonus(stake),Math.random,illustrative.vertical);
 assert.equal(exact(free.bonus.total),exact(r.gross));
 const t=summarize([{gross:r.gross,spent:stake},{gross:j.gross,spent:stake}]);
 assert.equal(exact(t.net),'4870125000000000000048.7');
});
test('affordability parser never accepts fractions, negatives, or NaN as whole stakes',()=>{
 for(const b of ['0','a','-4','1.05','Infinity','1e-1','2e99999'])assert.equal(inputWhole(b),null);
 assert.equal(inputWhole('0',{zero:true}),0);
 assert.equal(inputWhole('1,230'),1230);
 assert.equal(whole('12345678901234567891.27'),'12345678901234567891');
 assert.equal(isWhole(20),true);assert.equal(isWhole(20.05),false);
 assert.equal(valid('oops'),false);assert.equal(exact(ratio('12345678901234567890',1,4)),'3086419725308641972.5');
});
