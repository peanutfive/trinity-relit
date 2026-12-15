import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection} from '../ranch-running.js';

const dirt='southern_dirt_road',hills='southern_foothills',flat='highway_eastern_desert';
async function reachFlat(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d','run se','run s'])await game.processInput(cmd);
  assert.equal(game.state.room,flat);
  return game;
}
async function restore(save){
  const game=createPrologueSession();await game.deserialize(save);return game;
}
async function go(game,cmd,room,cost){
  const start=game.state.turns,clock=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,room,cmd);
  assert.equal(game.state.turns-start,cost,cmd);
  assert.equal(desertClockView(game.state).seconds-clock,cost*15,cmd);
  assert.equal(game.state.dead,false,cmd);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
  assert.equal(roadrunnerView(game.state).birdRoom,room);
}
test('荒地经土路两条山径，读档后各向正确分流，土路折返仍可跑',async t=>{
  const game=await reachFlat();
  await go(game,'run s',dirt,20);
  const atRoad=game.serialize();
  const draw=t.mock.method(Math,'random',()=>0);
  for(const enter of ['ne','e']){
    const arrived=await restore(atRoad);await go(arrived,'run '+enter,hills,20);
    const summit=arrived.serialize();
    for(const [cmd,targets] of [
      ['n',['ranch_foothills','south_reservoir']],['nw',[flat,'se_yard']],['w',[flat,dirt]],
    ]){
      const count=draw.mock.callCount();
      assert.deepEqual(arrived.currentRoom().exits(arrived.state)[cmd].possibleTargets,targets);
      assert.equal(canRunRanchDirection(arrived.state,arrived.currentRoom(),cmd),true);
      assert.equal(draw.mock.callCount(),count);
      for(const [index,target] of targets.entries()){
        const active=await restore(summit);draw.mock.mockImplementation(()=>index*0.99);
        await go(active,'run '+cmd,target,20);
        assert.equal(active.state.chapter,['se_yard','south_reservoir'].includes(target)?'ranch':'desert');
      }
    }
    for(const cmd of ['s','sw']){
      const active=await restore(summit);await go(active,'run '+cmd,dirt,20);
      await go(active,'run n',flat,20);
    }
    await go(arrived,'run ne',hills,0);
  }
  const walked=await restore(atRoad);await go(walked,'ne',hills,30);await go(walked,'sw',dirt,30);
});
test('荒地东南、西南牧场返程特例保持，混合东向按实际选出的地点读档',async t=>{
  const game=await reachFlat(),start=game.serialize(),draw=t.mock.method(Math,'random',()=>0);
  await go(game,'run se',hills,20);
  for(const [roll,end] of [[0,hills],[0.99,'sw_ranch']]){
    const active=await restore(start);draw.mock.mockImplementation(()=>roll);await go(active,'run e',end,20);
    if(end==='sw_ranch'){
      await go(active,'run sw',flat,10);
      const westApproach=active.serialize();
      for(const returnDir of ['e','se']){
        const reload=await restore(westApproach);
        await go(reload,'run '+returnDir,'sw_ranch',20);
      }
    }else assert.deepEqual(active.currentRoom().exits(active.state).nw.possibleTargets,[flat,'se_yard']);
  }
});
test('土路临近时限时的跑步保留出发地和上一来向',async()=>{
  const game=await reachFlat();await go(game,'run s',dirt,20);
  const origin=game.state.counters.southern_foothills_origin;
  while(desertClockView(game.state).seconds<5*3600+25*60+15)await game.processInput('look');
  await game.processInput('run ne');
  assert.ok(game.state.dead);assert.equal(game.state.room,dirt);
  assert.equal(game.state.counters.southern_foothills_origin,origin);
});
