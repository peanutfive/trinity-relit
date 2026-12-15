import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {DESERT_ROOMS} from '../shack-story.js';

const ridge='ranch_foothills';
const routes=[
  {origin:'ne_ranch',inward:['n','ne','nw'],back:['se','s','sw'],wall:'se'},
  {origin:'north_reservoir',inward:['n','ne','e','nw'],back:['se','s','sw','w'],wall:'s'},
];
async function approach(origin) {
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state,7);
  game.state.take('spade');
  game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d','se','se','e'])await game.processInput(cmd);
  assert.equal(game.state.room,'ne_ranch');
  if(origin==='north_reservoir'){
    await move(game,'s','front_yard',1);
    await move(game,'ne',origin,1);
  }
  return game;
}
async function restore(save){
  const game=createPrologueSession();
  await game.deserialize(save);
  return game;
}
async function move(game,cmd,room,turns) {
  const before=game.state.turns,seconds=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,room,cmd);
  assert.equal(game.state.turns-before,turns,cmd);
  assert.equal(desertClockView(game.state).seconds-seconds,turns*15,cmd);
  assert.equal(game.state.dead,false);
}
for(const {origin,inward,back,wall} of routes){
  test(origin+' 各条北麓山路正常去程、存取后原路折返与跨章计时',async()=>{
    const game=await approach(origin);
    await move(game,wall,origin,0);
    const start=game.serialize();
    for(const direction of inward){
      const atRidge=await restore(start);
      await move(atRidge,direction,ridge,20);
      assert.equal(atRidge.state.chapter,'desert');
      const exits=DESERT_ROOMS[ridge].exits(atRidge.state);
      assert.deepEqual(exits.nw.possibleTargets,['tower_eastern_foothills','ne_of_tower']);
      if(origin==='ne_ranch')assert.deepEqual(exits.w.possibleTargets,['east_of_tower','shallow_crater']);
      for(const blocked of ['ne','e'])await move(atRidge,blocked,ridge,0);
      const save=atRidge.serialize();
      for(const returning of back){
        const after=await restore(save);
        await move(after,returning,origin,30);
        assert.equal(after.state.chapter,'ranch');
        assert.equal(roadrunnerView(after.state).birdRoom,origin);
        assert.ok(after.state.has('spade') && after.state.wearing('watch'));
      }
    }
  });
}
test('从北岸沿东南返程时遇到截止，仍身处北麓',async()=>{
  const game=await approach('north_reservoir');
  await move(game,'e',ridge,20);
  const origin=game.state.counters.ranch_foothills_origin;
  while(desertClockView(game.state).seconds<5*3600+23*60)await game.processInput('look');
  await game.processInput('se');
  assert.ok(game.state.dead);
  assert.equal(game.state.room,ridge);
  assert.equal(game.state.chapter,'desert');
  assert.equal(game.state.counters.ranch_foothills_origin,origin);
  assert.ok(game.state.has('spade'));
});
