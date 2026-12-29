import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {isBlocked} from '../world.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {SCENES} from '../scene-manifest.js';
import {shedDisplayTurn,shedView} from '../shed-clock.js';
import {shedDetailAction} from '../shed-art.js';
import {lookoutSeat,coverPose,sentryView,takingCover,watchPose} from '../shed-sentries.js';
const shed='tower_roadside_shed';
async function here(){
  const game=await atTower();
  for(let i=0;i<4;i++)await game.processInput('run s');
  assert.equal(game.state.room,shed);
  return game;
}
function identify(s,suffix,point){
  const all=getHotspots(s),o=pointerTarget(all,point,{padding:10});
  assert.equal(o.id,shed+':'+suffix);
  assert.equal(o.actions[0].command,'examine soldiers');
  assert.equal(nearbyTarget(all,{...o,face:'up'})?.id,o.id);
  assert.ok(!isBlocked(SCENES[shed],o.x,o.y));
  for(const [x,y] of Object.values(SCENES[shed].exitAnchors)){
    assert.ok(Math.hypot(o.x-x,o.y-y)>=13,'观察站位不可触发出口');
  }
}
test('观察窗口和门内只触发所见物，未举镜不能提前看到钥匙',async()=>{
  const g=await here(),s=g.state;
  identify(s,'lookout',lookoutSeat);
  const pick=(x,y)=>pointerTarget(getHotspots(s),{x,y},{padding:10})?.actions[0].command;
  assert.equal(pick(319,121),'examine jeeps');
  assert.equal(pick(350,122),'listen');
  for(const above of [false,true]){
    const offset=above?172:0;
    const hit=(cmd,x,y)=>shedDetailAction(s,cmd,{x,y:y+offset},above);
    assert.equal(hit('examine jeeps',259,44),'examine-soldiers');
    assert.equal(hit('examine jeeps',200,45),'examine-soldiers');
    assert.equal(hit('examine shelter',230,57),'look-inside-shelter');
    assert.equal(hit('look behind shed',238,60),'look-inside-shelter');
    assert.equal(hit('look inside shelter',230,57),undefined);
    assert.equal(hit('examine shelter',240,135),undefined);
  }
  const t=s.turns;
  for(const cmd of ['examine soldiers','examine shelter','look inside shelter'])await g.processInput(cmd);
  assert.equal(s.turns,t+3);
  assert.ok(!s.hasFlag('shelter_case_seen')&&!s.itemAt('key_padlock'));
});
test('两分钟广播分离车内观察和跳车页，重载只能在壕沟看人',async()=>{
  const g=await here(),s=g.state;
  while(s.turns<s.counters.desert_clock_arrival_turn+116)await g.processInput('look');
  const pages=[];
  g.ui.text=g.ui.system=line=>pages.push(line);
  const action='examine soldiers';
  await g.processInput(action);
  for(const lang of [0,1]){
    const story=pages.map(p=>p.split('\n\n')[lang]??p);
    const index=story.findIndex(takingCover);
    assert.ok(index>0);
    assert.ok(sentryView(action,story[0]));
    assert.ok(!sentryView(action,story[index]));
    assert.ok(shedView(s,shedDisplayTurn(s,story,index-1)).drivers);
    assert.ok(!shedView(s,shedDisplayTurn(s,story,index)).drivers);
  }
  const restored=(await restore(g.serialize())).state;
  assert.equal(shedDetailAction(restored,'examine jeeps',{x:259,y:44},false),undefined);
  identify(restored,'trench',{x:426,y:131});
  const at=(x,y)=>pointerTarget(getHotspots(restored),{x,y},{padding:10})?.actions[0].command;
  assert.equal(at(353,117.5),'examine jeeps');
  assert.equal(at(346,126),'listen');
  assert.ok(!getHotspots(restored).some(o=>o.id===shed+':lookout'));
});
test('跳车后有落脚、奔跑和隐蔽的时序，关闭动效呈现最终位置',()=>{
  for(const i of [0,1,2]){
    const start=coverPose(i,0),end=coverPose(i,Infinity);
    assert.equal(end.phase,'trench');
    assert.ok(end.x-start.x>65);
    let previous=start.x;
    for(let n=1;n<=200;n++){
      const p=coverPose(i,n/60);
      assert.ok(p.x>=previous&&p.x-previous<1.1);
      if(p.phase==='run')assert.ok(p.y<p.ground);
      if(i>0)assert.ok(p.x-coverPose(i-1,n/60).x>5);
      previous=p.x;
    }
    assert.equal(coverPose(i,1).phase,'run');
    assert.deepEqual(coverPose(i,3.3),end);
  }
  assert.equal(watchPose(0).lift,1);
  assert.ok(watchPose(1.06).shine>watchPose(.45).shine);
});
