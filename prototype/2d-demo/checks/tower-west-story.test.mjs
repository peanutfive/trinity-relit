import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {OUTER_ROAD_ENDING,outerRoadEndingIntro,outerJeepDoorOpen} from '../tower-west-story.js';
import {riverEndingResult} from '../river-ending-story.js';

async function atTower(){
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=line=>lines.push(line);
  await engine.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=engine.state;s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  s.take('spade');s.wear('watch');
  const act=async(command,room,turns=1)=>{
    const before=engine.state.turns;lines.length=0;await engine.processInput(command);
    assert.equal(engine.state.room,room,command);
    assert.equal(engine.state.turns-before,turns,command);assert.ok(!engine.state.dead);
    return lines.join('\n');
  };
  await act('enter door','shack');await act('w','tower_platform');
  await act('d','tower_landing');await act('d','base_of_tower');
  assert.equal(roadrunnerView(s).birdRoom,'base_of_tower');
  return {engine,act};
}

test('塔西和塔西北三边按两个方向均可实走，来去各五分钟，读档后走鹃和手中物随行',async()=>{
  for(const loop of [
    [['w','west_of_tower'],['n','nw_of_tower'],['se','base_of_tower']],
    [['nw','nw_of_tower'],['s','west_of_tower'],['e','base_of_tower']],
  ]){
    const {engine,act}=await atTower();
    for(const [direction,destination] of loop){
      const clock=desertClockView(engine.state).seconds;
      assert.match(await act(direction,destination,20),/several minutes/);
      assert.equal(desertClockView(engine.state).seconds,clock+300);
      assert.equal(roadrunnerView(engine.state).birdRoom,destination);
      assert.equal(roadrunnerView(engine.state).visible,true);
      assert.ok(engine.state.visited.has(destination)&&engine.state.has('spade'));
      await engine.deserialize(engine.serialize());
      assert.ok(roadrunnerView(engine.state).visible);
      assert.equal(desertClockView(engine.state).seconds,clock+300);
    }
    assert.equal(engine.state.visited.has('sw_of_tower'),false);
  }
});

test('同一座远塔与山脊可以辨认，公路和土路按照观察者所在的位置给出各自方向',async()=>{
  const {engine,act}=await atTower();
  await act('w','west_of_tower',20);
  assert.match(await act('examine tower','west_of_tower'),/gray finger on the horizon/);
  assert.match(await act('观察远山','west_of_tower'),/mountains loom on the eastern horizon/);
  assert.match(await act('examine trail','west_of_tower'),/bends north and south/);
  assert.match(await act('examine road','west_of_tower'),/framework of steel/);
  assert.match(await act('examine framework','west_of_tower'),/barrel hanging inside/);
  assert.match(await act('查看悬筒','west_of_tower'),/openings, windows or markings/);
  await act('n','nw_of_tower',20);
  assert.match(await act('examine trail','nw_of_tower'),/bends south/);
  assert.match(await act('examine road','nw_of_tower'),/southeast towards the tower, and northwest/);
  assert.match(await act('examine tower','nw_of_tower'),/gray finger/);
  assert.match(await act('examine roadrunner','nw_of_tower'),/gray pheasant/);
  assert.equal(engine.state.itemAt('ruby'),'tower_ruby_box');
});

test('走鹃随玩家从塔西北走到独立的西北公路并折返，旧岔口存档可沿其余老路继续',async()=>{
  const {engine,act}=await atTower();
  await act('nw','nw_of_tower',20);
  const start=desertClockView(engine.state).seconds;
  await act('nw','tower_nw_road',20);
  assert.equal(desertClockView(engine.state).seconds,start+300);
  assert.ok(roadrunnerView(engine.state).visible);
  assert.match(await act('examine road','tower_nw_road'),/southeast towards the tower, and northwest into the desert/);
  assert.match(await act('examine lines','tower_nw_road'),/unusual about the instrument lines/);
  assert.match(await act('examine mountains','tower_nw_road'),/eastern horizon/);
  assert.match(await act('examine tower','tower_nw_road'),/gray finger on the horizon/);
  const saved=engine.serialize();await engine.deserialize(saved);
  assert.equal(roadrunnerView(engine.state).birdRoom,'tower_nw_road');
  await act('se','nw_of_tower',20);assert.ok(!engine.state.visited.has('paved_road_1'));
  const historical=createPrologueSession();
  await historical.transitionChapter({to:'desert',roomCandidates:['paved_road_1']});
  const old=historical.serialize();await historical.deserialize(old);
  assert.deepEqual(historical.currentRoom().exits(historical.state),{n:'paved_road_2',s:'crossroads',nw:'behind_shed'});
  await historical.processInput('se');assert.equal(historical.state.room,'paved_road_1');
  assert.ok(!historical.state.visited.has('nw_of_tower'));
  await historical.processInput('n');assert.equal(historical.state.room,'paved_road_2');
});

async function atOuterRoad(){
  const session=await atTower();
  const {act,engine}=session;
  await act('nw','nw_of_tower',20);await act('nw','tower_nw_road',20);
  const before=desertClockView(engine.state).seconds;
  await act('nw','tower_outer_road',20);
  assert.equal(desertClockView(engine.state).seconds,before+300);
  assert.ok(roadrunnerView(engine.state).visible);
  return session;
}

test('109到534往返带走鹃与持物，公路、灯光、吉普各自对应原版景物',async()=>{
  const {engine,act}=await atOuterRoad();
  const r='tower_outer_road';
  assert.match(await act('examine jeep',r),/caked with mud.*door facing you is closed/);
  assert.match(await act('examine road',r),/northwest into the desert/);
  assert.match(await act('examine lines',r),/instrument lines/);
  assert.match(await act('examine roadrunner',r),/gray pheasant/);
  const clock=desertClockView(engine.state).seconds;
  const saved=engine.serialize();await engine.deserialize(saved);
  assert.equal(desertClockView(engine.state).seconds,clock);
  assert.equal(roadrunnerView(engine.state).birdRoom,r);
  await act('se','tower_nw_road',20);await act('nw',r,20);
  assert.ok(engine.state.has('spade'));
  assert.match(await act('nw',r,0),/Perhaps you should take a moment/);
});

test('首次向灯光走会原地提醒，提醒可原地保存；再走或先主动观察再走都会进河岸',async()=>{
  for(const start of ['nw','examine shelters','examine searchlights']){
    const {engine,act}=await atOuterRoad();
    let saved;engine.onAutosave=copy=>{saved=copy;};
    const response=await act(start,'tower_outer_road',start==='nw'?0:1);
    assert.match(response,start==='nw'?/take a moment/:/brightly illuminated/);
    assert.equal(saved.state.dead,false);
    await engine.deserialize(saved);
    const before=engine.serialize();
    await engine.processInput('nw');
    const after=engine.state;
    assert.ok(after.dead);
    assert.equal(after.room,before.state.room);
    assert.equal(after.turns,before.state.turns);
    assert.equal(after.score,before.state.score);
    assert.deepEqual([...after.visited],before.state.visited);
    assert.equal(saved.state.dead,false);
    const result=riverEndingResult(before.state,after.serialize());
    assert.equal(result.intro,outerRoadEndingIntro);
    assert.equal(result.turns,before.state.turns);
  }
});

test('最后一刻先查看再前行，房舍结局先于当地倒计时，离开再来仍记得已观察',async()=>{
  const {engine,act}=await atOuterRoad();
  await act('观察房舍','tower_outer_road');
  await act('se','tower_nw_road',20);await act('nw','tower_outer_road',20);
  while(desertClockView(engine.state).display!=='5:29:45 am')await act('look','tower_outer_road');
  const before=engine.state.turns;await engine.processInput('nw');
  assert.ok(engine.state.hasFlag(OUTER_ROAD_ENDING));
  assert.ok(!engine.state.hasFlag(DESERT_ENDING));
  assert.equal(engine.state.turns,before);
});

test('534的车门可开可关，重复尝试照常耗时，门态在返回与读档后仍与车的外观一致',async()=>{
  const {engine,act}=await atOuterRoad(),road='tower_outer_road';
  assert.match(await act('examine jeep door',road),/door is closed/);
  assert.match(await act('close door',road),/already closed/);
  assert.match(await act('open door',road),/You open the door/);
  assert.match(await act('open door',road),/already open/);
  assert.ok(outerJeepDoorOpen(engine.state));
  const snapshot=engine.serialize();assert.ok(outerJeepDoorOpen(snapshot.state));
  await engine.deserialize(snapshot);
  assert.match(await act('观察吉普车',road),/facing you is still open/);
  await act('se','tower_nw_road',20);await act('nw',road,20);
  assert.match(await act('examine door',road),/door is open/);
  assert.match(await act('关闭车门',road),/You close the door/);
  assert.match(await act('观察吉普车',road),/facing you is closed/);
  assert.equal(outerJeepDoorOpen(engine.state),false);
  assert.match(await act('nw',road,0),/take a moment to examine the shelters/);
  assert.ok(!engine.state.visited.has('jeep'));
});
