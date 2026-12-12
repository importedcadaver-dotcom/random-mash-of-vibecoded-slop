import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDen,nudge,advanceDryCorner,nestBlanket,DRY_CORNER_MS} from '../dist/den.js';
test('wet blanket stays wet on ledge, no repeat tap or reload makes it dry',()=>{
 let state=nudge(readDen({blanket:'nest',fold:'damp'}),'blanket');
 assert.equal(state.dryLeft,DRY_CORNER_MS);
 assert.equal(nudge(state,'blanket'),state);assert.equal(nestBlanket(state),state);
 state=advanceDryCorner(state,1000);
 assert.equal(readDen(JSON.parse(JSON.stringify(state))).dryLeft,11000);
 assert.equal(advanceDryCorner(state,-15),state);
 assert.equal(advanceDryCorner(state,3600000).dryLeft,9500);
 for(let i=0;i<11;i++)state=advanceDryCorner(state,1000);
 assert.equal(state.fold,'good');assert.equal(nudge(state,'blanket').blanket,'nest');
 assert.equal(readDen({blanket:'drying',fold:'good'}).dryLeft,0);
});
