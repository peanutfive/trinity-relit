import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {roadrunnerView} from '../roadrunner-story.js';

const northwest='nw_ranch',southwest='sw_ranch',north='ranch_foothills',south='southern_foothills';
async function corner(origin,run=false){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  const route=origin===northwest?['se','se']:['se','se','s'];
  for(const cmd of route)await game.processInput(run?'run '+cmd:cmd);
  assert.equal(game.state.room,origin);
  return game;
}
async function restore(saved){
  const game=createPrologueSession();await game.deserialize(saved);return game;
}
async function move(game,cmd,target,cost){
  const before=game.state.turns,time=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,target,cmd);
  assert.equal(game.state.turns-before,cost,cmd);
  assert.equal(desertClockView(game.state).seconds-time,cost*15,cmd);
  assert.equal(game.state.dead,false,cmd);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
  assert.equal(roadrunnerView(game.state).birdRoom,target);
}
test('西北角东北与西南角东南进山，按旧路来向走或跑返回',async()=>{
  for(const [origin,to,out,back] of [[northwest,north,'ne','sw'],[southwest,south,'se','nw']]){
    const game=await corner(origin),start=game.serialize();
    for(const run of [false,true]){
      const active=await restore(start),prefix=run?'run ':'';
      await move(active,prefix+out,to,run?10:20);
      const atRidge=await restore(active.serialize());
      await move(atRidge,prefix+back,origin,run?20:30);
      assert.equal(atRidge.state.chapter,'ranch');
    }
  }
});
test('西南山路的北向岔路可走或跑，穿过两处山麓后，分岔按最新来路',async t=>{
  const game=await corner(southwest,true);await move(game,'run se',south,10);
  const start=game.serialize();
  const draw=t.mock.method(Math,'random',()=>0);
  for(const run of [false,true]){
    const prefix=run?'run ':'',cost=run?20:30;
    for(const [n,room] of [[0,north],[0.99,'south_reservoir']]){
      const active=await restore(start);draw.mock.mockImplementation(()=>n);
      const saved=active.serialize().state,count=draw.mock.callCount();
      assert.ok(canRunRanchDirection(active.state,active.currentRoom(),'n'));
      assert.deepEqual(saved,active.serialize().state);
      assert.equal(draw.mock.callCount(),count);
      await move(active,prefix+'n',room,cost);
      assert.equal(active.state.chapter,room===north?'desert':'ranch');
      if(room!==north)continue;
      const crossed=active.serialize();
      for(const [dir,to,side] of [['s',south,0],['s','north_reservoir',0.99],
        ['sw','north_reservoir',0],['sw','ne_ranch',0.99]]){
        const branch=await restore(crossed);draw.mock.mockImplementation(()=>side);
        await move(branch,prefix+dir,to,cost);
        if(to===south){
          const routes=branch.currentRoom().exits(branch.state);
          assert.deepEqual(routes.n.possibleTargets,[north,'south_reservoir']);
          assert.notEqual(routes.nw?.to,southwest);
        }
      }
    }
  }
});
test('随机山路跑步途中到时，不提前写目标房间的来路或章节',async t=>{
  const game=await corner(southwest,true);await move(game,'run se',south,10);
  const start=game.serialize(),draw=t.mock.method(Math,'random',()=>0);
  for(const choice of [0,0.99]){
    const active=await restore(start);draw.mock.mockImplementation(()=>choice);
    while(desertClockView(active.state).seconds<5*3600+25*60+15)await active.processInput('look');
    const counters={...active.state.counters};
    await active.processInput('run n');
    assert.ok(active.state.dead);
    assert.equal(active.state.room,south);
    assert.equal(active.state.chapter,'desert');
    assert.equal(active.state.counters.southern_foothills_origin,counters.southern_foothills_origin);
    assert.equal(active.state.counters.ranch_foothills_origin,counters.ranch_foothills_origin);
  }
});
