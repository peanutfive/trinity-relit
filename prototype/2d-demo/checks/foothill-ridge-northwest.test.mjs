import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';

const ridge='ranch_foothills',eastHills='tower_eastern_foothills',towerNE='ne_of_tower';
async function fromTower(){
  const game=createPrologueSession();await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  return game;
}
async function travel(game,cmd,target,cost){
  const turn=game.state.turns,time=desertClockView(game.state).seconds;
  await game.processInput(cmd);assert.equal(game.state.room,target);assert.equal(game.state.turns-turn,cost);
  assert.equal(desertClockView(game.state).seconds-time,cost*15);assert.equal(game.state.dead,false);
  assert.equal(roadrunnerView(game.state).birdRoom,target);assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
}

test('塔东北向东或东南走入北麓，重开后西及西北都固定返塔东北，其余南路仍保留两种去处',async()=>{
  const game=await fromTower();await travel(game,'ne',towerNE,20);const towerSave=game.serialize();
  for(const heading of ['e','se']){
    await game.deserialize(towerSave);await travel(game,heading,ridge,20);const ridgeSave=game.serialize();
    assert.deepEqual(game.currentRoom().exits(game.state).sw.possibleTargets,['north_reservoir','ne_ranch']);
    assert.deepEqual(game.currentRoom().exits(game.state).s.possibleTargets,['southern_foothills','north_reservoir']);
    for(const back of ['w','nw']){
      await game.deserialize(ridgeSave);
      assert.equal(game.currentRoom().exits(game.state)[back].possibleTargets,undefined);
      await travel(game,back,towerNE,30);
    }
  }
});
test('从牧场、浅坑、东面山麓来，西北可到两地；抵达东面山麓才刷新其来向',async t=>{
  for(const route of [['se','se','n'],['se','ne'],['n','ne','s']]){
    const game=await fromTower();
    const enter=t.mock.method(Math,'random',()=>0);
    try{for(const cmd of route)await game.processInput(cmd);}finally{enter.mock.restore();}
    assert.equal(game.state.room,ridge);const saved=game.serialize();
    for(const [choice,to] of [[0,eastHills],[.99,towerNE]]){
      await game.deserialize(saved);const rng=t.mock.method(Math,'random',()=>choice);
      try{
        assert.deepEqual(game.currentRoom().exits(game.state).nw.possibleTargets,[eastHills,towerNE]);
        assert.equal(rng.mock.callCount(),0);await travel(game,'nw',to,30);
      }finally{rng.mock.restore();}
      if(to===eastHills){
        assert.equal(game.state.cnt('eastern_foothills_origin'),0);
        assert.deepEqual(game.currentRoom().exits(game.state).s.possibleTargets,[ridge,towerNE]);
      }else assert.equal(game.state.counters.eastern_foothills_origin,saved.state.counters.eastern_foothills_origin);
    }
  }
});
