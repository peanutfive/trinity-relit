import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection} from '../ranch-running.js';

const ridge='ranch_foothills', east='east_of_tower',crater='shallow_crater';

test('塔区七个入口可赶路，读档后固定返程各回原路，反向耗时多十拍',async()=>{
  const g=await tower(),start=g.serialize();
  for(const [dir,origin,approaches,returns] of [
    ['e',east,['ne','e','se'],['sw','w','nw']],
    ['se',crater,['e','ne'],['sw','w']],
    ['ne','ne_of_tower',['e','se'],['w','nw']],
  ]){
    await g.deserialize(start);
    await walk(g,'run '+dir,origin,10);
    const atRoad=g.serialize();
    for(const heading of approaches)for(const pace of ['run ','walk ']){
      await g.deserialize(atRoad);
      const cost=pace==='run '?10:20;
      await walk(g,pace+heading,ridge,cost);
      const arrival=g.serialize();
      for(const back of returns){
        await g.deserialize(arrival);
        assert.ok(canRunRanchDirection(g.state,g.currentRoom(),back));
        await walk(g,pace+back,origin,cost+10);
      }
    }
  }
});

test('旧浅坑东路通向旧沙地，不能套用北麓赶路规则',async()=>{
  const g=await tower();
  await walk(g,'run se',crater,10);
  const saved=g.serialize();
  delete saved.state.counters.crater_west_route;
  await g.deserialize(saved);
  assert.equal(canRunRanchDirection(g.state,g.currentRoom(),'e'),false);
  assert.equal(canRunRanchDirection(g.state,g.currentRoom(),'ne'),true);
});
async function tower() {
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  return game;
}
async function walk(game,dir,target,cost) {
  const start=game.state.turns,time=desertClockView(game.state).seconds;
  await game.processInput(dir);
  assert.equal(game.state.room,target);assert.equal(game.state.turns-start,cost);
  assert.equal(desertClockView(game.state).seconds-time,cost*15);
  assert.equal(roadrunnerView(game.state).birdRoom,target);
  assert.ok(!game.state.dead && game.state.has('spade') && game.state.wearing('watch'));
}
test('塔东三路和浅坑两路入北麓，重开存档后西侧认出来路',async()=>{
  for(const [start,origin,entries,returns] of [
    ['e',east,['ne','e','se'],['sw','w','nw']],['se',crater,['ne','e'],['sw','w']],
  ]){
    const game=await tower();await walk(game,start,origin,20);
    const before=game.serialize();
    for(const direction of entries){
      await game.deserialize(before);await walk(game,direction,ridge,20);
      const saved=game.serialize();
      assert.deepEqual(game.currentRoom().exits(game.state).s.possibleTargets,['southern_foothills','north_reservoir']);
      for(const back of returns){
        const restored=createPrologueSession();await restored.deserialize(saved);
        assert.equal(restored.currentRoom().exits(restored.state)[back].to,origin);
        await walk(restored,back,origin,30);
      }
    }
  }
});

test('从牧场进入北麓向西可抵塔东或浅坑，仅在行走时选择，浅坑落地后沿真实西路',async t=>{
  const game=await tower();
  await walk(game,'se',crater,20);await walk(game,'se','nw_ranch',20);await walk(game,'n',ridge,20);
  const saved=game.serialize();
  for(const [roll,destination] of [[0,east],[.99,crater]]){
    await game.deserialize(saved);
    const rand=t.mock.method(Math,'random',()=>roll);
    try{
      const exits=game.currentRoom().exits(game.state);
      assert.deepEqual(exits.w.possibleTargets,[east,crater]);assert.equal(exits.sw.to,'nw_ranch');assert.equal(rand.mock.callCount(),0);
      await walk(game,'w',destination,30);
    }finally{rand.mock.restore();}
    if(destination===crater)assert.equal(game.currentRoom().exits(game.state).w.to,'south_of_tower');
  }
});

test('从东面山麓折返也有两处西向目的地，进入新近路途中到时不会提前记录来向',async t=>{
  const game=await tower();await walk(game,'n','north_of_tower',20);
  await walk(game,'ne','tower_eastern_foothills',20);
  const rng=t.mock.method(Math,'random',()=>0);
  try{await walk(game,'s',ridge,30);}finally{rng.mock.restore();}
  assert.deepEqual(game.currentRoom().exits(game.state).w.possibleTargets,[east,crater]);
  const fresh=await tower();
  await walk(fresh,'e',east,20);
  while(desertClockView(fresh.state).seconds<5*3600+26*60)await fresh.processInput('look');
  await fresh.processInput('ne');
  assert.ok(fresh.state.dead);assert.equal(fresh.state.room,east);
  assert.equal(fresh.state.counters.ranch_foothills_origin,undefined);
});
