import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {pointInPolygon,isBlocked} from '../world.js';
import {houseExit,openedPassage,housePages} from '../ranch-house-exploration.js';
import {isRanchTrail,ranchClue,trailTime} from '../ranch-exploration.js';
import {watchTravelBudget} from '../desert-clock.js';
import {craterReturnMarker} from '../shallow-crater.js';
import {sentryReaction} from '../shed-art.js';
import {shedChoices} from '../roadside-shed-story.js';

const gate='nw_ranch',yard='back_yard',crater='shallow_crater',south='south_of_tower';
const road='tower_south_highway',fork='tower_far_south_highway',shed='tower_roadside_shed';
function at(room,elapsed=0){
  const s=new GameState();
  s.chapter=SCENES[room].chapter;s.room=room;
  s.setCnt('desert_clock_arrival_turn',100);
  s.turns=100+elapsed;s.placeItem('watch','worn');
  return s;
}

test('纱门、铁门两面开后可原地继续，挪到门扇仍能关门，不能把穿门用到其他道路',()=>{
  for(const [room,noun,dir] of [['spare_room','screen door','w'],[yard,'screen door','e'],[yard,'iron gate','nw'],[gate,'iron gate','se']]){
    const s=at(room),open='open '+noun;
    s.setFlag('back_yard_'+noun.replace(' ','_')+'_open');
    const objects=getHotspots(s),handle=objects.find(o=>o.actions[0]?.command==='close '+noun);
    const feet={x:handle.x,y:handle.y,face:'down'};
    const passage=openedPassage(room,objects,feet,open,{...feet});
    assert.equal(passage.actions[0].command,dir,room);
    assert.ok(houseExit(room,sceneExits(room,s).find(o=>o.dir===dir)));
    assert.equal(openedPassage(room,objects,feet,open,{...feet,x:feet.x+20}),undefined);
    assert.equal(openedPassage(room,objects,feet,'close '+noun,feet),undefined);
    assert.equal(openedPassage(room,objects,feet,open,feet).followThrough,true);
  }
  assert.equal(houseExit(gate,{dir:'nw'}),false);
  assert.equal(houseExit(gate,{dir:'se',locked:true}),false);
});

test('走廊门洞、浅坑岔路与南北公路末端有唯一指向，不抢走墙与路面的观察点',()=>{
  for(const [room,dir,x,y] of [
    [yard,'s',236,253],['hallway','n',237,24],['hallway','s',200,284],
    [crater,'w',14,146],[crater,'nw',53,110],[south,'s',231,276],[south,'e',472,172],
    [south,'n',240,116],[road,'s',101,277],[road,'n',155,119],[fork,'s',233,267],[fork,'n',240,112],
  ]){
    const hits=Object.entries(SCENES[room].exitPointerPolygons).filter(([,poly])=>pointInPolygon(x,y,poly));
    assert.deepEqual(hits.map(([key])=>key),[dir]);
    const obj=pointerTarget(getHotspots(at(room)),{x,y},{padding:7});
    if(obj)assert.equal(obj.actions[0].command,dir);
  }
  const lines=['石墙高三四英尺，把牧场房屋围了一圈。'];
  assert.match(housePages(lines,at(yard),true,'look over stone wall')[0],/铺面公路/);
  assert.deepEqual(housePages(lines,at(yard),true,'examine stone wall'),lines);
});

test('浅坑左右分岔的返回标记尊重行走方向，旧路线不预告塔南',()=>{
  const scene=SCENES[crater],atFork={x:40,y:148};
  assert.equal(craterReturnMarker(scene,{...atFork,face:'left'}),'w');
  assert.equal(craterReturnMarker(scene,{...atFork,face:'up'}),'nw');
  assert.equal(craterReturnMarker(scene,{...scene.sourceArrivals.base_of_tower}),'nw');
  const s=at(crater);
  assert.match(ranchClue(s),/径直往西能到塔南/);
  s.setCnt('crater_west_route',2);
  assert.doesNotMatch(ranchClue(s),/塔南/);
  assert.equal(isRanchTrail(crater,{target:'desert_5'}),false);
});

test('两处铺面路的中文观察均指向实际的西北路线，英文记录仍保留原始方位',async()=>{
  const e=createPrologueSession(),lines=[];
  await e.transitionChapter({to:'ranch',roomCandidates:[gate]});
  e.ui.text=t=>lines.push(t);
  for(const room of [gate,crater]){
    assert.equal(e.state.room,room);
    lines.length=0;
    await e.processInput('examine road');
    assert.match(lines.join(''),/northeast/);
    assert.match(lines.join(''),/铺面公路向西北/);
    if(room===gate)await e.processInput('run nw');
  }
});

test('腕表预估以实际剩余拍数为界，岔路、旧档和收起手表都不猜时间',()=>{
  for(const [room,target] of [[crater,south],[south,crater],[south,road],[road,fork],[fork,shed],[shed,fork]]){
    const s=at(room,104),exit={target};
    assert.equal(watchTravelBudget(s),20);
    assert.equal(trailTime(s,exit,false),'步行 5分');
    s.turns+=10;
    assert.equal(trailTime(s,exit,false),'步行来不及');
    assert.equal(trailTime(s,exit,true),'跑 2分30秒');
    s.turns++;
    assert.equal(trailTime(s,exit,true),'赶路也来不及');
    assert.equal(trailTime(s,{target:'southern_dirt_road'},false),'');
    assert.equal(trailTime(s,{target,possibleTargets:[target,'other']},false),'');
    s.placeItem('watch','pocket');
    assert.equal(trailTime(s,exit,true),'');
    s.placeItem('watch','worn');delete s.counters.desert_clock_arrival_turn;
    assert.equal(watchTravelBudget(s),null);
    assert.equal(trailTime(s,exit,true),'');
  }
});

test('士兵移动到壕沟后可直接选中，掩体入口随人影离去恢复，警觉在换对象后保留',()=>{
  const s=at(shed,116);
  const pick=(x,y)=>pointerTarget(getHotspots(s),{x,y})?.actions[0]?.command;
  assert.notEqual(pick(435,132),'examine soldiers');
  assert.equal(pick(405,122),'examine thin man');
  assert.match(ranchClue(s),/车边/);
  s.setFlag('shed_voice_heard');s.turns++;
  assert.match(ranchClue(s),/壕沟.*出声/);
  const target=getHotspots(s).find(o=>o.id===shed+':trench');
  assert.ok(target&&!isBlocked(SCENES[shed],target.x,target.y));
  assert.equal(pick(435,132),'examine soldiers');
  assert.equal(pick(405,122),'examine thin man');
  s.turns++;
  assert.equal(pick(405,122),'examine shelter');
  assert.equal(shedChoices(s,'examine soldiers').find(o=>o.command==='talk to soldiers').label,'再喊一声');
  assert.equal(sentryReaction(.1,1),0);
  assert.equal(sentryReaction(.5,1),1);
  assert.equal(sentryReaction(3,1),0);
  assert.equal(sentryReaction(Infinity,0),0);
});
