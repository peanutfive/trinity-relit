import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {roadrunnerView} from '../roadrunner-story.js';

async function visit({bird=true}={}){
  const e=createPrologueSession(),out=[];
  e.ui.text=t=>out.push(t);
  await e.transitionChapter({to:'ranch',roomCandidates:['front_deck']});
  const s=e.state;s.take('binoculars');s.take('cage');s.moveItem('dead_lemming','cage');
  s.setFlag('cottage_magpie_escaped');s.clearFlag('ne_yard_outside_door_open');
  if(bird){s.setFlag('roadrunner_entered_white_door');s.setFlag('roadrunner_at_your_side');}
  const act=async(c,elapsed=1)=>{
    const turn=e.state.turns;out.length=0;await e.processInput(c);
    assert.equal(e.state.turns-turn,elapsed,c);assert.ok(!e.state.dead,c);return out.join('\n');
  };
  await act('n');assert.equal(s.room,'ne_yard');
  return {e,act};
}

test('从前平台到东北院和卧室往返，两侧观察同一扇门，关门尝试通行不耗回合',async()=>{
  const {e,act}=await visit();assert.match(await act('examine stone wall'),/three or four feet/);
  assert.match(await act('examine ground'),/a roadrunner on the ground/);
  assert.match(await act('examine floor',0),/see any floor here/);
  assert.match(await act('listen to windows',0),/hear any windows here/);
  assert.match(await act('examine door'),/outside door is closed/);
  assert.match(await act('listen to door'),/outside door is silent/);
  assert.match(await act('look through door'),/outside door is closed/);
  assert.match(await act('w',0),/outside door is closed/);assert.match(await act('in',0),/outside door is closed/);
  await act('open door');await act('w');assert.equal(e.state.room,'bedroom');
  assert.match(await act('examine wall',0),/don't need to refer to the wall/);
  assert.match(await act('look through door'),/Little can be seen/);
  await act('close door');await e.deserialize(e.serialize());
  assert.match(await act('e',0),/outside door is closed/);assert.match(await act('倾听外门'),/is silent/);
  await act('open door');await act('e');assert.match(await act('examine door'),/outside door is open/);
  await act('s');assert.equal(e.state.room,'front_deck');
});

test('空屋的浅色矩形线索可以查看、搜索、触摸；床不是可拾取道具，窗户无法推开',async()=>{
  const {e,act}=await visit();await act('open door');await act('w');
  const initial=e.state.score,positions={...e.state.itemLoc};
  for(const c of ['examine corner','搜寻印迹','look in corner'])
    assert.match(await act(c),/rectangular area in the corner, lighter than the floor/);
  assert.match(await act('触摸印迹'),/Fiddling with the corner/);
  assert.match(await act('examine bed',0),/see any bed here/);
  assert.match(await act('examine window'),/windows are closed/);
  assert.match(await act('open window'),/stubborn and hard to move/);
  assert.match(await act('look through window'),/Little can be seen/);
  assert.match(await act('examine glass'),/windows are closed/);
  assert.equal(e.state.score,initial);assert.deepEqual(e.state.itemLoc,positions);
});

test('地板搜索只列眼前的散物与走鹃，笼内旅鼠、手中望远镜不会误列，取回后更新',async()=>{
  const {e,act}=await visit();await act('open door');await act('w');assert.ok(roadrunnerView(e.state).visible);
  assert.match(await act('examine floor'),/a roadrunner on the floor/);
  await act('drop cage');const dropped=await act('search floor');
  assert.match(dropped,/a birdcage and a roadrunner/);assert.doesNotMatch(dropped,/dead lemming|binoculars/);
  await act('drop binoculars');await e.deserialize(e.serialize());
  const both=await act('搜索地板');for(const name of ['a birdcage','a pair of binoculars','a roadrunner'])assert.ok(both.includes(name),both);
  await act('take cage');const remaining=await act('search floor');
  assert.match(remaining,/a pair of binoculars and a roadrunner/);assert.doesNotMatch(remaining,/birdcage/);
  const empty=await visit({bird:false});await empty.act('open door');await empty.act('w');
  assert.match(await empty.act('examine ground'),/nothing unusual on the floor/);
});

test('角落、房间和木地板各自保焦，走近与倾听不移动，失败放置不改变物位',async()=>{
  const {e,act}=await visit();await act('open door');await act('w');
  e.state.take('ruby');
  assert.match(await act('look at corner through binoculars'),/focus the binoculars on the corner/);
  await e.deserialize(e.serialize());
  assert.doesNotMatch(await act('用望远镜看印迹'),/focus the binoculars/);
  assert.match(await act('look at area through binoculars'),/focus the binoculars on the room/);
  assert.match(await act('用望远镜看地板'),/focus the binoculars on the floor/);
  assert.match(await act('倾听角落'),/corner is silent/);
  assert.match(await act('enter corner'),/already close/);
  assert.match(await act('put ruby in corner'),/impossible/);
  assert.match(await act('把望远镜放在角落'),/impossible/);
  assert.ok(e.state.carrying('binoculars')&&e.state.carrying('ruby'));
  await act('drop ruby');assert.match(await act('put ruby in corner',0),/not holding/);
  assert.equal(e.state.itemAt('ruby'),'bedroom');await act('take ruby');
  await act('drop binoculars');
  assert.match(await act('look behind corner'),/pair of binoculars here/);
  await act('take binoculars');
  assert.ok(e.state.carrying('binoculars')&&e.state.carrying('ruby'));
  assert.match(await act('look at bed through binoculars',0),/see any bed/);
  assert.match(await act('look under mattress',0),/vocabulary/);
  assert.equal(e.state.room,'bedroom');
});

test('卧室、备用房、浴室共用窗焦点，转看洗手池才换焦，敲玻璃不打开窗',async()=>{
  const {e,act}=await visit();await act('open door');await act('w');
  const lens='look at window through binoculars';
  assert.match(await act(lens),/focus the binoculars/);
  await act('w');assert.doesNotMatch(await act(lens),/focus the binoculars/);
  await act('n');assert.equal(e.state.room,'bathroom');
  assert.doesNotMatch(await act('用望远镜看玻璃'),/focus the binoculars/);
  assert.match(await act('look at sink through binoculars'),/focus the binoculars on the sink/);
  assert.equal(e.state.cnt('binoculars_shore_target'),42);
  assert.match(await act('敲敲玻璃'),/no point/);
  assert.match(await act('pull window'),/stubborn/);
  assert.match(await act('examine glass'),/windows are closed/);
  assert.match(await act(lens),/focus the binoculars/);
  assert.equal(e.state.cnt('binoculars_shore_target'),41);
  await act('put binoculars in sink');
  assert.equal(e.state.itemAt('binoculars'),'ranch_basin');
  await act('take binoculars from sink');assert.ok(e.state.carrying('binoculars'));
});

test('备用房墙图可反复查看，背面与下方没有暗格，推动或尝试取下都不改变位置',async()=>{
  const {e,act}=await visit();
  await act('open door');await act('w');await act('w');
  assert.equal(e.state.room,'spare_room');
  const inventory=e.state.inventoryList();
  for(const cmd of ['examine map','read map','阅读挂图'])
    assert.match(await act(cmd),/map included/);
  assert.match(await act('look behind map'),/nothing behind/);
  assert.match(await act('look under map'),/unusual under/);
  for(const cmd of ['push map','turn map','take map'])assert.match(await act(cmd),/firmly attached/);
  assert.match(await act('examine wall map',0),/another way/);
  await act('look at map through binoculars');
  assert.equal(e.state.cnt('binoculars_shore_target'),45);
  await e.deserialize(e.serialize());
  assert.doesNotMatch(await act('用望远镜看挂图'),/focus the binoculars/);
  assert.match(await act('look at wall through binoculars'),/focus the binoculars on the wall/);
  assert.equal(e.state.cnt('binoculars_shore_target'),28);
  assert.match(await act('look at ground through binoculars'),/focus that closely/);
  assert.match(await act('look at floor through binoculars'),/focus the binoculars on the floor/);
  assert.equal(e.state.cnt('binoculars_shore_target'),24);
  assert.deepEqual(e.state.inventoryList(),inventory);
});
