import test from 'node:test';
import assert from 'node:assert/strict';
import {desertClockView} from '../desert-clock.js';
import {canRunRanchDirection} from '../ranch-running.js';

import {atTower,restore,go} from './desert-road-fixture.mjs';

const flat='highway_eastern_desert',south='south_of_tower';
const straight='tower_south_highway',junction='tower_far_south_highway';
const approaches=[
  [south,['s'],['se']], [straight,['s','s'],['ne','e','se']], [junction,['s','s','s'],['ne']],
  ['southern_dirt_road',['run se','run s','run s'],['n']],
  ['southern_foothills',['run se','run s','run se'],['w']],
  ['shallow_crater',['run se'],['s']], ['nw_ranch',['run se','run se'],['w']],
  ['sw_ranch',['run se','run se','run s'],['sw']],['se_ranch',['run se','run se','run s','run e'],['sw']],
];
for(const [origin,commands,enters] of approaches){
  test(origin+' 走入东侧荒地，西侧三向读档后仍可跑回实际公路',async t=>{
    const game=await atTower(),draw=t.mock.method(Math,'random',()=>0);
    for(const cmd of commands)await game.processInput(cmd);
    assert.equal(game.state.room,origin);const beginning=game.serialize();
    const road=[south,straight,junction].includes(origin);
    for(const enter of enters){
      draw.mock.mockImplementation(()=>0);const active=await restore(beginning);
      if(road){
        await go(active,enter,flat,20);
        await active.deserialize(beginning);await go(active,'run '+enter,flat,10);
      }else await active.processInput('run '+enter);
      assert.equal(active.state.room,flat);const saved=active.serialize();
      for(const [dir,options] of [['sw',[junction,straight]],['w',[straight]],['nw',[straight,south]]]){
        const targets=options.includes(origin)?[origin]:options;
        const count=draw.mock.callCount(),route=active.currentRoom().exits(active.state)[dir];
        assert.deepEqual(route.possibleTargets??[route.to],targets);
        assert.ok(canRunRanchDirection(active.state,active.currentRoom(),dir));
        assert.equal(draw.mock.callCount(),count);
        assert.deepEqual(active.serialize().state,saved.state);
        for(const [index,target] of targets.entries()){
          for(const running of [false,true]){
            const fork=await restore(saved);draw.mock.mockImplementation(()=>index*0.99);
            await go(fork,(running?'run ':'')+dir,target,running?20:30);
          }
        }
      }
    }
  });
}
test('缺少荒地来向的旧档仍可步行，赶路途中到时保留起点和进入记录',async()=>{
  const game=await atTower();await game.processInput('s');await game.processInput('run se');
  const save=game.serialize();
  delete save.state.counters.eastern_highway_desert_origin;
  const older=await restore(save);
  for(const heading of ['sw','w','nw']){
    assert.equal(canRunRanchDirection(older.state,older.currentRoom(),heading),false);
    await go(older,'run '+heading,flat,0);
  }
  await go(older,'w',straight,30);
  const origin=game.state.counters.eastern_highway_desert_origin;
  while(desertClockView(game.state).seconds<5*3600+25*60)await game.processInput('look');
  const onTime=game.serialize();
  await game.processInput('run w');assert.ok(game.state.dead);assert.equal(game.state.room,straight);
  await game.deserialize(onTime);await game.processInput('look');await game.processInput('run w');
  assert.ok(game.state.dead);assert.equal(game.state.room,flat);assert.equal(game.state.counters.eastern_highway_desert_origin,origin);
});
