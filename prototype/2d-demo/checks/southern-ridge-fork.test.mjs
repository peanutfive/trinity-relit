import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {roadrunnerView} from '../roadrunner-story.js';

const south='southern_foothills',north='ranch_foothills',flat='highway_eastern_desert',yard='se_yard';
async function fork(t){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d','e','e'])await game.processInput(cmd);
  assert.equal(game.state.room,north);
  const draw=t.mock.method(Math,'random',()=>0);
  await move(game,'s',south,30);
  return {saved:game.serialize(),draw};
}
async function restore(save){
  const game=createPrologueSession();await game.deserialize(save);return game;
}
async function move(game,cmd,target,cost){
  const start=game.state.turns,clock=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,target,cmd);
  assert.equal(game.state.turns-start,cost,cmd);
  assert.equal(desertClockView(game.state).seconds-clock,cost*15,cmd);
  assert.equal(game.state.dead,false,cmd);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
}
test('北麓折返后的西北岔口步行与跑步均可通两处，读图不抽签',async t=>{
  const {saved,draw}=await fork(t);
  for(const [room,roll] of [[flat,0],[yard,0.99]]){
    for(const [cmd,cost] of [['nw',30],['run nw',20]]){
      const game=await restore(saved);
      draw.mock.mockImplementation(()=>roll);
      const before=game.serialize().state,count=draw.mock.callCount();
      assert.deepEqual(game.currentRoom().exits(game.state).nw.possibleTargets,[flat,yard]);
      assert.ok(canRunRanchDirection(game.state,game.currentRoom(),'nw'));
      assert.equal(draw.mock.callCount(),count);
      assert.deepEqual(game.serialize().state,before);
      await move(game,cmd,room,cost);
      assert.equal(game.state.chapter,room===yard?'ranch':'desert');
      assert.equal(roadrunnerView(game.state).birdRoom,room);
      const landed=game.serialize();
      if(room===yard){
        for(const [heading,destination] of [['n','front_deck'],['w','sw_yard'],['se','se_ranch']]){
          const continued=await restore(landed);
          await move(continued,heading,destination,1);
        }
      }else{
        const restored=await restore(landed);
        assert.deepEqual(restored.currentRoom().exits(restored.state).e.possibleTargets,[south,'sw_ranch']);
        if(cmd==='run nw'){
          await move(restored,'run se',south,20);
          const exits=restored.currentRoom().exits(restored.state);
          assert.deepEqual(exits.nw.possibleTargets,[flat,yard]);
          assert.deepEqual(exits.n.possibleTargets,[north,'south_reservoir']);
        }
      }
    }
  }
});
test('岔口途中截止保留山麓和来路，未提前写荒地来源',async t=>{
  const {saved,draw}=await fork(t);
  for(const roll of [0,0.99]){
    const game=await restore(saved);
    draw.mock.mockImplementation(()=>roll);
    const original=game.state.counters.eastern_highway_desert_origin;
    while(desertClockView(game.state).seconds<5*3600+25*60+15)await game.processInput('look');
    await game.processInput('run nw');
    assert.ok(game.state.dead);
    assert.equal(game.state.room,south);
    assert.equal(game.state.chapter,'desert');
    assert.equal(game.state.counters.eastern_highway_desert_origin,original);
    assert.ok(game.state.has('spade') && game.state.wearing('watch'));
  }
});
