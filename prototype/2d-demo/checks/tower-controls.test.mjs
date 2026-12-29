import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {cycleGardenTarget,gardenTargets} from '../garden-interaction.js';
import {canSelectNearby} from '../wabe-exploration.js';
import {towerClue,towerInSight,towerLadderWarning} from '../tower-watch.js';
import {DESERT_ENDING} from '../desert-clock.js';
import {TOWER_ENDING} from '../tower-ladder.js';

const foot='base_of_tower',landing='tower_landing';
const rung=(s,heldItem)=>pointerTarget(getHotspots(s,{heldItem}),{x:118,y:91},{padding:10});
function prepare(s,exposure,left){
  s.setCnt('tower_exposure',exposure);
  s.turns=s.counters.desert_clock_arrival_turn+124-left;
}

test('塔脚两种输入都能分辨锁下空地、箱前地面、木箱和箱盖上的宝石',async()=>{
  const {state:s}=await atTower();
  const objects=getHotspots(s);
  for(const padding of [0,10]){
    const action=(x,y)=>keyboardInteraction(s,pointerTarget(objects,{x,y},{padding}))?.command;
    assert.equal(action(181,175),undefined);
    assert.equal(action(198,181),'look down');
    for(const [x,y] of [[175,168],[183,169],[199,168]])assert.equal(action(x,y),'examine box');
    assert.equal(action(190,159),'examine ruby');
  }
});

test('持镜点梯或按 F 均只观察，原地对焦一次。收镜后仍然可以上梯',async()=>{
  const game=await atTower(),s=game.state;
  prepare(s,3,6);
  s.take('binoculars');
  const held={heldItem:'binoculars'};
  const near=nearbyTarget(getHotspots(s,held),{x:120,y:172,face:'left'});
  assert.equal(near.id,rung(s,'binoculars').id);
  const action=keyboardInteraction(s,near,held);
  assert.equal(action.command,'look at ladder through binoculars');
  assert.match(action.hint,/举镜.*梯/);
  const before=s.turns;
  await game.processInput(action.command);
  assert.equal(s.room,foot);assert.equal(s.turns,before+1);
  assert.equal(s.cnt('binoculars_shore_target'),68);
  assert.equal(s.cnt('tower_exposure'),3);
  const bare=keyboardInteraction(s,rung(s));
  assert.equal(bare.command,'u');assert.match(bare.hint,/探照灯/);
  await game.processInput(bare.command);
  assert.equal(s.room,landing);assert.ok(s.hasFlag(TOWER_ENDING));
});

test('塔脚贴近目标后可以双向切换，焦点落在画中物件，移动和切换不耗时',async()=>{
  const {state:s}=await atTower(),before=s.serialize(),objects=getHotspots(s);
  assert.ok(canSelectNearby(s));
  for(const [x,y,commands] of [[132,176,['u','examine lines']],[146,178,['examine lines','examine box']],
     [136,158,['u','examine tower']]]){
    const feet={x,y,face:'left'};
    const choices=gardenTargets(objects,feet);
    assert.deepEqual(choices.map(o=>keyboardInteraction(s,o).command).sort(),commands.sort());
    for(const target of choices){
      const next=cycleGardenTarget(objects,feet,target.id);
      assert.notEqual(next.id,target.id);
      assert.equal(cycleGardenTarget(objects,feet,next.id,-1),target);
      assert.ok(target.focusPoint);
    }
  }
  assert.deepEqual(s.serialize(),before);
});

test('灯下最后一次暴露与腕表分别判断，最后两种上梯落点吻合。未佩表不预报时间',async()=>{
  const initial=await atTower();
  for(const left of [0,1,2,6]){
    const game=await restore(initial.serialize()),s=game.state;
    prepare(s,3,left);
    assert.ok(towerInSight(s));
    const hint=keyboardInteraction(s,rung(s)).hint;
    assert.match(hint,left<2?/时间不够/:/探照灯/);
    assert.match(towerClue(s),left<2?/半分钟.*来不及/:/梯台.*发现/);
    await game.processInput('u');
    assert.equal(s.room,left===0?foot:landing);
    assert.ok(s.hasFlag(left<2?DESERT_ENDING:TOWER_ENDING));
    assert.ok(!s.hasFlag(left<2?TOWER_ENDING:DESERT_ENDING));
  }
  const s=initial.state;
  prepare(s,2,2);
  assert.match(towerLadderWarning(s,'u'),/折返/);
  s.take('watch');
  assert.equal(towerLadderWarning(s,'u'),'');
  assert.doesNotMatch(towerClue(s),/半分钟/);
});

test('带灯梯台可直接撤回，重读后仍保留危险提示和方向',async()=>{
  const game=await atTower();
  prepare(game.state,2,6);
  await game.processInput('u');
  const resumed=await restore(game.serialize()),s=resumed.state;
  assert.equal(s.room,landing);assert.ok(towerInSight(s));
  const atEntry=face=>nearbyTarget(getHotspots(s),{x:198,y:200,face});
  assert.equal(atEntry('right'),undefined);
  assert.equal(atEntry('left').id,'landing:cables');
  assert.match(towerClue(s),/左下.*地面.*右上.*塔顶/);
  const down=pointerTarget(getHotspots(s),{x:151,y:218});
  assert.match(keyboardInteraction(s,down).hint,/回地面/);
  const t=s.turns;
  await resumed.processInput('d');
  assert.equal(s.room,foot);assert.equal(s.turns,t+1);assert.equal(s.cnt('tower_exposure'),3);
});

test('在棚屋里可避光，西门只在再次出门会被发现时预警',async()=>{
  const {state:s}=await atTower();
  prepare(s,3,80);
  s.room='shack';
  const west=()=>keyboardInteraction(s,getHotspots(s).find(o=>o.id==='shack:passage:w')).hint;
  assert.match(west(),/发现/);
  assert.match(towerClue(s),/平台.*发现/);
  s.setCnt('tower_exposure',2);
  assert.doesNotMatch(west(),/发现/);
  assert.doesNotMatch(towerClue(s),/发现/);
});
