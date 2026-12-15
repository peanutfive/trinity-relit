import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection} from '../ranch-running.js';
const junction='tower_far_south_highway',flat='junction_western_desert',bend='tower_crossroads_highway',crossing='tower_desert_crossroads';
async function start(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d','run se','run s','run s','nw','run w'])await game.processInput(cmd);
  assert.equal(game.state.room,flat);
  return game;
}
async function restore(save){const game=createPrologueSession();await game.deserialize(save);return game;}
async function go(game,cmd,target,cost){
  const start=game.state.turns,clock=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,target,cmd);assert.equal(game.state.turns-start,cost,cmd);
  assert.equal(desertClockView(game.state).seconds-clock,15*cost);
  assert.equal(game.state.dead,false);assert.equal(roadrunnerView(game.state).birdRoom,target);
  assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
}
test('西侧荒地来向丢失时仍能步行到公路，不凭空指定来路',async t=>{
  const game=await start();
  t.mock.method(Math,'random',()=>0);
  for(const invalid of [undefined,0,-1,999]){
    const save=game.serialize();
    if(invalid===undefined)delete save.state.counters.junction_western_desert_origin;
    else save.state.counters.junction_western_desert_origin=invalid;
    const active=await restore(save);
    assert.equal(canRunRanchDirection(active.state,active.currentRoom(),'e'),false);
    await go(active,'e',junction,30);
  }
});
test('由南岔口进荒地，读档后北行可到两条公路；再入荒地按新来路返回',async t=>{
  const game=await start(),origin=game.serialize(),draw=t.mock.method(Math,'random',()=>0);
  for(const [chosen,target,backDirs] of [[0,bend,['s','sw','w']],[0.99,crossing,['s']]]){
    const upward=await restore(origin);
    const draws=draw.mock.callCount(),before=upward.serialize().state;
    assert.deepEqual(upward.currentRoom().exits(upward.state).n.possibleTargets,[bend,crossing]);
    assert.ok(canRunRanchDirection(upward.state,upward.currentRoom(),'n'));
    assert.equal(draw.mock.callCount(),draws);assert.deepEqual(upward.serialize().state,before);
    draw.mock.mockImplementation(()=>chosen);
    await go(upward,'run n',target,20);
    const road=upward.serialize();
    for(const back of backDirs){
      const active=await restore(road);await go(active,'run '+back,flat,10);
      const returned=active.serialize();
      for(const dir of ['n','ne','e']){
        const targets=dir==='n'||target===bend?[target]:[junction,bend];
        for(const [i,arrival] of targets.entries()){
          const continued=await restore(returned);
          draw.mock.mockImplementation(()=>i*0.99);
          await go(continued,'run '+dir,arrival,20);
        }
      }
      const walked=await restore(road);await go(walked,back,flat,20);
    }
    const walked=await restore(origin);
    draw.mock.mockImplementation(()=>chosen);await go(walked,'n',target,30);
  }
});
test('荒地北行截止前等号抵达，途中过时保留荒地和来源',async t=>{
  const game=await start();
  while(desertClockView(game.state).seconds<5*3600+25*60)await game.processInput('look');
  const exact=game.serialize(),draw=t.mock.method(Math,'random',()=>0);
  for(const [roll,target] of [[0,bend],[0.99,crossing]]){
    draw.mock.mockImplementation(()=>roll);
    const arrived=await restore(exact);await arrived.processInput('run n');
    assert.ok(arrived.state.dead);assert.equal(arrived.state.room,target);
    const late=await restore(exact);await late.processInput('look');await late.processInput('run n');
    assert.ok(late.state.dead);assert.equal(late.state.room,flat);
    assert.equal(late.state.counters.junction_western_desert_origin,1);
  }
});
