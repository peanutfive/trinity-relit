import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
const flat='crossroads_southern_desert',junctionFlat='junction_western_desert';
test('从南面荒漠经东北或正东穿到岔口西侧，存读后可以分岔回公路',async t=>{
  const game=await atTower(),draw=t.mock.method(Math,'random',()=>0);
  for(const [cmd,room,cost] of [['sw','sw_of_tower',20],['w','tower_southern_desert',20],['run s',flat,20]]){
    await go(game,cmd,room,cost);
  }
  const old=game.serialize();
  for(const di of ['ne','e']){
    for(const [prefix,cost] of [['',30],['run ',20]]){
      const fork=await restore(old);await go(fork,prefix+di,junctionFlat,cost);
      const saved=fork.serialize(),view=fork.currentRoom().exits(fork.state);
      const road='tower_crossroads_highway',junction='tower_far_south_highway';
      assert.deepEqual(view.n.possibleTargets,[road,'tower_desert_crossroads']);
      assert.deepEqual(view.ne.possibleTargets,[junction,road]);
      assert.deepEqual(view.e.possibleTargets,[junction,road]);
      for(const heading of ['n','ne','e'])for(const [i,target] of view[heading].possibleTargets.entries()){
        draw.mock.mockImplementation(()=>i*0.99);
        const back=await restore(saved);await go(back,'run '+heading,target,20);
      }
    }
  }
});
