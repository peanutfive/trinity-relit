import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {icehouseChoices,parseIcehouse} from '../icehouse-observation.js';
import {getRanchHotspots} from '../ranch-actions.js';
import {pointerTarget} from '../interaction-targets.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {SCENES} from '../scene-manifest.js';
import {isSegmentWalkable} from '../world.js';

async function enter(withWood=false){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'ranch',roomCandidates:['hallway']});
  if(withWood)e.state.take('splinter');
  async function act(cmd,delta=1,room='icehouse'){
    const turn=e.state.turns;
    lines.length=0;await e.processInput(cmd);
    assert.equal(e.state.turns-turn,delta,cmd);assert.equal(e.state.room,room,cmd);
    return lines.join(' ');
  }
  await act('d');
  return {e,act};
}

test('天光和随身光源分开，近看东侧楼梯时留在冰库，真实出口仍可走',async()=>{
  const {e,act}=await enter();
  for(const cmd of ['examine light','查看光源','examine splinter','examine gray light','examine chamber','examine cellar'])
    assert.match(await act(cmd,0),/can't see/);
  const objects=getRanchHotspots(e.state);
  const opening=pointerTarget(objects,{x:440,y:67});
  assert.equal(opening.id,'icehouse:daylight');
  assert.equal(pointerTarget(objects,{x:373,y:130}).id,'icehouse:passage:e');
  assert.match(await act(opening.actions[0].command),/up to the hallway/);
  const [up,under]=icehouseChoices(e.state,'look up');
  assert.match(await act(up.command),/Little can be seen/);
  assert.match(await act(under.command),/already at the bottom/);
  assert.match(await act('look outside'),/Little can be seen/);
  assert.match(await act('look in stairs'),/inside a stairway/);
  assert.match(await act('look behind stairs'),/nothing behind/);
  assert.match(await act('look northwest'),/unusual in that direction/);
  await act('e',1,'hallway');
  assert.equal(parseIcehouse(e.state,'look under stairs'),null);
  assert.deepEqual(icehouseChoices(e.state,'look up'),[]);
});

test('冰库墙壁与天花板，触摸、倾听、低头查看均消耗一拍',async()=>{
  const {e,act}=await enter();
  const wall=pointerTarget(getRanchHotspots(e.state),{x:215,y:54});
  assert.match(await act(wall.actions[0].command),/cool and clammy/);
  const [ceiling]=icehouseChoices(e.state,'touch wall');
  const [quiet]=icehouseChoices(e.state,ceiling.command);
  assert.match(await act(ceiling.command),/about the ceiling/);
  assert.match(await act(quiet.command),/ceiling is silent/);
  assert.match(await act('touch ceiling'),/wouldn't do anything useful/);
  assert.match(await act('look under floor'),/under the floor/);
  assert.match(await act('smell'),/don't smell/);
  assert.match(await act('examine wall',0),/don't need/);
  assert.match(await act('look down'),/nothing unusual on the floor/);
});

test('发光木片放下后随存档留在冰库，另一侧的走廊没有光源，拾取后不重复列出',async()=>{
  const {e,act}=await enter(true);
  assert.match(await act('examine light'),/about a foot long/);
  assert.match(await act('turn off light'),/couldn't turn that off/);
  await act('drop splinter');
  assert.match(await act('look down'),/splinter \(providing light\)/);
  assert.match(await act('touch splinter'),/old and squishy/);
  assert.match(await act('smell light'),/dank with corruption/);
  await act('u',1,'hallway');
  assert.match(await act('examine light',0,'hallway'),/can't see/);
  await e.deserialize(e.serialize());await act('w');
  assert.match(await act('examine splinter'),/phosphorescence/);
  const take=icehouseChoices(e.state,'examine splinter').find(a=>a.id==='ice-pickup');
  await act(take.command);
  assert.equal(e.state.itemAt('splinter'),'inventory');
  assert.doesNotMatch(await act('look down'),/splinter/);
  assert.ok(!icehouseChoices(e.state,'examine splinter').some(a=>a.id==='ice-pickup'));
});

test('下楼后放下的木片，避开走鹃头部、楼梯和人物衣角',async()=>{
  const {e,act}=await enter(true);
  const player={x:300,y:154,face:'left'};
  const bird={kind:'companion_bird',x:275,y:163};
  const before={...e.state.serialize(),visual:{player,hotspots:[bird]}};
  await act('drop splinter');
  rememberIndoorDrops(before,e.state,SCENES.icehouse);
  await e.deserialize(e.serialize());
  const objects=getRanchHotspots(e.state),o=objects.find(a=>a.itemId==='splinter');
  assert.ok(Math.abs(o.x-bird.x)>=25||Math.abs(o.y-bird.y)>=19);
  assert.ok(isSegmentWalkable(SCENES.icehouse,player,o));
  assert.equal(pointerTarget(objects,{x:o.x,y:o.y-7}).id,o.id);
  assert.equal(pointerTarget(objects,{x:375,y:130}).id,'icehouse:passage:e');
});
