import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {exitDistance,pointInPolygon,findPath} from '../world.js';
import {pointerTarget} from '../interaction-targets.js';
import {getHotspots} from '../interaction-catalog.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {canRewindEncounter,encounterClue} from '../ranch-encounter.js';
import {ranchClue,sandApproach,sandForecast,trailTime} from '../ranch-exploration.js';
import {screePose} from '../mountain-optics-art.js';
import {shedView,passingShedTurn} from '../shed-clock.js';
import {enterSouthernDirtRoad} from '../southern-dirt-road-story.js';
import {southernFoothillEntrance} from '../southern-foothills-story.js';

const dirt='southern_dirt_road',shed='tower_roadside_shed',fork='tower_far_south_highway';
const flat='highway_eastern_desert',hills='southern_foothills',bend='tower_crossroads_highway';
const cross='tower_desert_crossroads',wall='desert_blockhouse';
function at(room,left){
  const s=new GameState();s.chapter='desert';s.room=room;s.wear('watch');
  s.setCnt('desert_clock_arrival_turn',200);s.turns=324-left;
  return s;
}
const exit=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);

test('棚东近路与东南长路不能按终点合并。预判折返须包含去程的一拍',()=>{
  const s=at(shed,21),east=exit(s,'e'),se=exit(s,'se');
  assert.equal(east.target,se.target);
  assert.equal(sandForecast(s,east,false,false),'15秒');
  assert.equal(sandForecast(s,se,false,true),'长按跑 2分30秒');
  s.turns++;
  assert.match(sandForecast(s,east,true,false),/来不及折返/);
  assert.match(ranchClue(s),/折返/);
  s.turns+=12;
  assert.match(sandForecast(s,se,false,false),/赶路也来不及/);
  assert.match(sandForecast(s,east,false,true),/15秒/);
  s.placeItem('watch','pocket');
  assert.equal(sandForecast(s,east,false,true),'');
  assert.doesNotMatch(ranchClue(s),/来不及/);
});

test('车辙沿实际来向变化，四种来路读牌不改变计时、物品或出口',()=>{
  for(const origin of [shed,fork,flat,hills]){
    const s=at(dirt,20);
    enterSouthernDirtRoad(origin).act(s);
    const before=s.serialize();
    for(const dir of ['w','nw']){
      const road=exit(s,dir);
      assert.equal(road.target,origin===shed?shed:fork);
      assert.equal(sandForecast(s,road,false,false),origin===shed?'只够赶路':'15秒');
      assert.equal(trailTime(s,road,true),origin===shed?'跑 5分':'15秒');
    }
    assert.deepEqual(s.serialize(),before);
    delete s.counters.desert_clock_arrival_turn;
    assert.equal(sandForecast(s,exit(s,'n'),false,false),'');
  }
});

test('朝地平线探路先停在路牌范围内，重复点击才出发，车辙末端直接通行',()=>{
  const s=at(dirt,56);
  for(const dir of ['n','ne','e']){
    const start={x:78,y:139},way=exit(s,dir),spot=sandApproach(dirt,way,start);
    assert.ok(exitDistance(way,spot)>way.radius && exitDistance(way,spot)<55);
    assert.ok(findPath(SCENES[dirt],start,spot,{nearest:true}).length);
    assert.equal(sandApproach(dirt,way,spot),null);
  }
  enterSouthernDirtRoad(shed).act(s);
  assert.equal(sandApproach(dirt,exit(s,'nw'),{x:230,y:211}),null);
  for(const [x,y] of [[82,140],[166,190]])
    assert.equal(pointerTarget(getHotspots(s),{x,y})?.id,dirt+':road');
  assert.equal(pointerTarget(getHotspots(s),{x:131,y:167})?.id,undefined);
});

test('候选落点不用于预测方向，读图和估时不能触发随机选择',t=>{
  const s=at(dirt,36);
  southernFoothillEntrance.act(s);s.room=hills;
  t.mock.method(Math,'random',()=>assert.fail('选路前不得决定落点'));
  for(const dir of ['w','n','nw']){
    const trail=exit(s,dir);
    assert.equal(trail.possibleTargets.length,2);
    assert.match(sandForecast(s,trail,false,false),/去向不定.*7分30秒/);
    assert.match(sandForecast(s,trail,true,false),/去向不定.*5分/);
    s.placeItem('watch','pocket');
    assert.equal(sandForecast(s,trail,false,true),'去向不定');
    s.wear('watch');
  }
  assert.equal(trailTime(s,exit(s,'ne'),true),'');
  assert.match(ranchClue(s),/南或西南/);
});

test('弯道、土路和碉堡来回方向均有唯一入口，走鹃旧落点不再截住东南路肩',()=>{
  for(const [room,dir,x,y] of [
    [shed,'e',474,162],[fork,'se',472,215],[fork,'nw',28,107],[dirt,'nw',36,120],
    [flat,'s',238,283],[hills,'sw',109,276],[bend,'nw',72,107],[bend,'se',330,281],
    [cross,'sw',7,247],[cross,'se',448,276],[wall,'ne',412,119],
  ]){
    const hit=Object.entries(SCENES[room].exitPointerPolygons).filter(([,p])=>pointInPolygon(x,y,p));
    assert.deepEqual(hit.map(([d])=>d),[dir],room);
    assert.ok(!pointerTarget(getHotspots(at(room,35)),{x,y}),room);
  }
});

test('入山动作有先后和落地，关闭动画或切走后没有残影',()=>{
  assert.equal(screePose(0,1),null);
  const start=screePose(0,0),mid=screePose(.16,0),end=screePose(1,0);
  assert.ok(mid.y<mid.ground && end.y===end.ground && start.x>end.x && end.y>start.y);
  for(const age of [1.6,Infinity])for(let i=0;i<7;i++)assert.equal(screePose(age,i),null);
});

test('北上时入口近景跟随路上的动作页，先有身影再消失，落地后不重播',()=>{
  const before=at(shed,56),s=at(fork,46);
  const pages=['你跑了几分钟。','瘦男人若有所思地吸了口烟斗。','瘦男人不安地叹了口气，转身消失在掩体里。','到了岔口'];
  const turns=pages.map((_,i)=>passingShedTurn(before,s,pages,i));
  assert.deepEqual(turns,[null,269,270,null]);
  assert.equal(shedView(s,turns[1]).man,true);
  assert.equal(shedView(s,turns[2]).man,false);
  assert.equal(passingShedTurn(null,s,pages,1),null);
});

test('碉堡遭遇可回到本次十字路口，惊醒不丢失重试，离开或错位档不能套用',async()=>{
  const g=await atTower();
  for(const cmd of ['run s','run s','run s','run nw','run nw'])await g.processInput(cmd);
  const snap=()=>{
    const room=g.state.room,[x,y]=SCENES[room].spawn;
    return makeVisualSave(g,{room,x,y,face:'left'});
  };
  assert.equal(g.state.room,cross);
  const origin=snap();
  g.state.setCnt('runner_foot_x_'+cross,393);g.state.setCnt('runner_foot_y_'+cross,238);
  assert.equal(pointerTarget(getHotspots(g.state),{x:414,y:231},{padding:10})?.id,undefined);
  await go(g,'run sw',wall,10);
  const packet={...snap(),encounterDeparture:origin};
  assert.deepEqual(parseVisualSave(packet).encounterDeparture,origin);
  assert.match(encounterClue(g.state),/醒来/);
  for(const change of [
    p=>p.encounterDeparture.engine.state.turns++,
    p=>p.encounterDeparture.engine.state.counters.desert_clock_arrival_turn++,
    p=>p.engine.state.flags.splice(p.engine.state.flags.indexOf('runner_perched_on_shepherd'),1),
    p=>p.bankDeparture=origin,
  ]){
    const bad=structuredClone(packet);change(bad);assert.throws(()=>parseVisualSave(bad));
  }
  await g.processInput('examine dog');
  assert.ok(g.state.dead && canRewindEncounter(origin.engine.state,g.state));
  await g.deserialize(packet.engine);
  await g.processInput('run ne');
  assert.equal(g.state.room,cross);
  assert.equal(canRewindEncounter(origin.engine.state,g.state),false);
});
