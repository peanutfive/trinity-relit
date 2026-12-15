import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
const junction='tower_far_south_highway',flat='junction_western_desert';
async function reachJunction(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d','s','s','s'])await game.processInput(cmd);
  assert.equal(game.state.room,junction);return game;
}
async function restore(saved){
  const game=createPrologueSession();await game.deserialize(saved);return game;
}
async function act(game,cmd,target,cost){
  const before=game.state.turns,time=desertClockView(game.state).seconds,lines=[];
  game.ui.text=line=>lines.push(line);await game.processInput(cmd);
  assert.equal(game.state.turns-before,cost,cmd);assert.equal(game.state.room,target,cmd);
  assert.equal(desertClockView(game.state).seconds-time,cost*15);
  assert.equal(game.state.dead,false);assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
  return lines.join(' ');
}
test('岔口西与西南通往独立荒地，走跑与读档返程保留时间和走鹃',async()=>{
  const game=await reachJunction(),start=game.serialize();
  for(const dir of ['w','sw'])for(const prefix of ['','run ']){
    const active=await restore(start);
    assert.match(await act(active,prefix+dir,flat,prefix?10:20),/Empty tracts of desert/);
    assert.equal(roadrunnerView(active.state).birdRoom,flat);
    const arrival=active.serialize();
    for(const back of ['ne','e']){
      const continued=await restore(arrival);
      await act(continued,prefix+back,junction,prefix?20:30);
      assert.equal(roadrunnerView(continued.state).birdRoom,junction);
    }
  }
});
test('荒地八个方向望见沙漠，远塔和东方山脉可观察，南方免费拒绝走跑',async()=>{
  const game=await reachJunction();await act(game,'run w',flat,10);
  for(const dir of ['n','ne','e','se','s','sw','w','nw']){
    assert.match(await act(game,'look '+dir,flat,1),/see the desert/);
  }
  for(const [cmd,match] of [['examine tower',/gray finger/],['examine mountains',/eastern horizon/],
    ['examine horizon',/Little can be seen/],['examine road',/Empty tracts/],['listen',/anything unusual/]]){
    assert.match(await act(game,cmd,flat,1),match);
  }
  assert.match(await act(game,'examine foothills',flat,0),/can't see any foothills/);
  assert.match(await act(game,'s',flat,0),/nothing but trackless desert/);
  const continued=await restore(game.serialize());
  assert.match(await act(continued,'run sw',flat,0),/Nothing but trackless desert/);
  assert.match(await act(continued,'sw',flat,0),/Little else but desert/);
  assert.match(await act(continued,'run s',flat,0),/nothing but trackless desert/);
});
test('入荒地途中截止仍在公路，来向未提前写入',async()=>{
  const game=await reachJunction();
  while(desertClockView(game.state).seconds<5*3600+27*60+45)await game.processInput('look');
  await game.processInput('run sw');
  assert.equal(game.state.dead,true);assert.equal(game.state.room,junction);
  assert.equal(game.state.counters.junction_western_desert_origin,undefined);
});
