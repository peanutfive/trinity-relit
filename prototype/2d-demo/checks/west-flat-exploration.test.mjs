import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {approachingExit,exitDistance,isSegmentWalkable,pointInPolygon} from '../world.js';
import {westernHighwayOrigin,WESTERN_HIGHWAY_DESERT as flat} from '../western-highway-desert-story.js';
import {junctionOrigin,JUNCTION_WESTERN_DESERT as junction} from '../junction-western-desert-story.js';
import {flatObstacle,ranchClue,sandApproach,sandForecast,sandTrail,needsSprint} from '../ranch-exploration.js';
import {watchTravelBudget} from '../desert-clock.js';

const road='tower_south_highway',south='south_of_tower',fork='tower_far_south_highway',bend='tower_crossroads_highway';
const flank='sw_of_tower',sw='tower_southwest_road',crossing='tower_desert_crossroads';
const entrance=(s,d)=>sceneExits(s.room,s).find(e=>e.dir===d);
function probe(s,d){
  const exit=entrance(s,d),scene=SCENES[s.room];
  assert.ok(sandTrail(s.room,exit));
  assert.ok(pointInPolygon(exit.x,exit.y,scene.exitPointerPolygons[d]),s.room+' '+d);
  const p=sandApproach(s.room,exit,{x:240,y:184},exit);
  assert.ok(p && exitDistance(exit,p)>exit.radius && exitDistance(exit,p)<55,s.room+' '+d);
  assert.ok(isSegmentWalkable(scene,p,exit));
  assert.ok(approachingExit(exit,p,exit));
  assert.equal(sandApproach(s.room,exit,p),null);
  return exit;
}

test('从塔南公路三处进入荒地，先辨路再出发，八个出向均可预览且不会预抽岔路',async t=>{
  const g=await atTower();
  await go(g,'run s',south,10);
  await go(g,'run s',road,10);
  const saved=g.serialize();
  for(const out of ['nw','w','sw']){
    const game=await restore(saved);
    const way=probe(game.state,out);
    assert.equal(sandForecast(game.state,way,false,true),'长按跑 2分30秒');
    await go(game,'run '+out,flat,10);
    const {state:s}=await restore(game.serialize());
    assert.equal(westernHighwayOrigin(s),road);
    const original=s.serialize();
    const draw=t.mock.method(Math,'random',()=>assert.fail('查看没有选定的方向不能提前决定落点'));
    assert.match(ranchClue(s),/东北、正东和东南.*塔南公路/);
    for(const dir of ['n','nw','w','ne','e','se','s','sw']){
      const e=probe(s,dir);
      const ambiguous=['n','nw','w'].includes(dir);
      assert.equal(Boolean(e.possibleTargets),ambiguous);
      assert.equal(sandForecast(s,e,false,true),(ambiguous?'去向不定 · ':'')+'长按跑 5分');
      if(['ne','e','se'].includes(dir))assert.equal(e.target,road);
    }
    assert.deepEqual(s.serialize(),original);
    draw.mock.restore();
    delete s.counters.western_highway_desert_origin;
    assert.doesNotMatch(ranchClue(s),/回到|赶路/);
    assert.equal(sandForecast(s,entrance(s,'ne'),false,true,false),'去向不定 · 步行 7分30秒');
    s.take('watch');
    assert.equal(sandForecast(s,entrance(s,'ne'),false,true,false),'去向不定');
  }
});

test('看表区分够走、须跑、仅够去程和错过时间，预览不走表',async()=>{
  const g=await atTower();
  await go(g,'run s',south,10);
  await go(g,'run s',road,10);
  const s=g.state,way=entrance(s,'sw');
  for(const [budget,pattern] of [[50,/步行 5分/],[49,/至少跑一程/],[39,/来回都得赶路/],
    [30,/来回都得赶路/],[29,/来不及折返/],[19,/只够跑去/],[9,/赶路也来不及/]]){
    while(watchTravelBudget(s)>budget)await g.processInput('look');
    assert.match(sandForecast(s,way,false,false),pattern);
    assert.equal(needsSprint(s,way),(budget>=10&&budget<20)||(budget>=30&&budget<40));
    assert.equal(watchTravelBudget(s),budget);
  }
});

async function fromRoad(path,out,returns,clue,destination=flat,origin=westernHighwayOrigin){
  const game=await atTower();
  for(const [dir,room] of path)await go(game,'run '+dir,room,10);
  const source=game.state.room;
  for(const enter of out){
    const trip=await restore(game.serialize());
    assert.equal(probe(trip.state,enter).target,destination);
    await go(trip,'run '+enter,destination,10);
    const inland=trip.serialize();
    assert.equal(origin(trip.state),source);
    assert.match(ranchClue(trip.state),clue);
    for(const back of returns){
      const copy=await restore(inland);
      const e=probe(copy.state,back);
      assert.equal(e.target,source);
      assert.equal(e.possibleTargets,undefined);
      await go(copy,'run '+back,source,20);
    }
  }
}

test('从塔南或路口东南公路进荒地，东北与正西按来向给出不同的返程',async()=>{
  await fromRoad([['s',south]],['sw'],['ne'],/东北.*回到塔南。/);
  await fromRoad([['s',south],['s',road],['s',fork],['nw',bend]],['n','ne','e'],['s','sw','w'],/回到路口东南公路/);
});

test('塔西南、西南公路、十字路口的六个入口按来向确定折返，存读档不改来路',async()=>{
  const path=[['s',south],['w',flank]];
  await fromRoad(path,['s','se'],['n','nw'],/回到塔西南/);
  path.push(['sw',sw]);
  const g=await atTower();
  for(const [dir,room] of path)await go(g,'run '+dir,room,10);
  const se=probe(g.state,'se');
  assert.ok(approachingExit(se,{x:447,y:259},{x:447,y:265}));
  assert.ok(approachingExit(se,{x:442,y:259},{x:447,y:264}));
  assert.ok(!approachingExit(se,{x:442,y:265},{x:447,y:265}));
  assert.ok(!approachingExit(se,{x:447,y:265},{x:447,y:259}));
  await fromRoad(path,['s','se','e'],['n','nw','w'],/回到西南公路/);
  path.push(['sw',crossing]);
  await fromRoad(path,['e'],['w'],/回到十字路口/);
});

test('岔口西侧六个入口按来路区分北、东北、正东的回程',async()=>{
  const path=[['s',south],['s',road],['s',fork]];
  await fromRoad(path,['w','sw'],['e','ne'],/东或东北.*南部公路岔口/,junction,junctionOrigin);
  path.push(['nw',bend]);
  await fromRoad(path,['s','sw','w'],['n','ne','e'],/北、东北或正东.*弯道/,junction,junctionOrigin);
  path.push(['nw',crossing]);
  await fromRoad(path,['s'],['n'],/向北.*十字路口/,junction,junctionOrigin);
});

test('岔口西侧预看岔路、断路与可能止步的东南路，不耗时也不决定去向',async t=>{
  const g=await atTower();
  for(const room of [south,road,fork])await go(g,'run s',room,10);
  await go(g,'run w',junction,10);
  const s=g.state,original=s.serialize();
  const draw=t.mock.method(Math,'random',()=>assert.fail('预看路面不能选定去向'));
  for(const d of ['s','sw']){
    const e=entrance(s,d);
    assert.equal(flatObstacle(junction,e),'路迹消失');
    assert.equal(sandTrail(junction,e),false);
    assert.equal(sandForecast(s,e,false,false),'');
  }
  for(const d of ['n','w'])assert.equal(sandForecast(s,probe(s,d),false,false),'去向不定 · 步行 7分30秒');
  const se=probe(s,'se');
  assert.equal(se.mayRefuse,true);
  assert.equal(sandForecast(s,se,false,true),'可能无路 · 长按跑 5分');
  assert.equal(sandForecast(s,se,false,false),'可能无路 · 步行 7分30秒');
  assert.deepEqual(s.serialize(),original);
  draw.mock.restore();
  for(const d of ['s','sw'])await go(g,'run '+d,junction,0);
  const shed='tower_roadside_shed',other=await atTower();
  for(const room of [south,road,fork,shed])await go(other,'run s',room,10);
  await go(other,'run w',junction,10);
  assert.equal(junctionOrigin(other.state),shed);
  const home=probe(other.state,'se');
  assert.equal(home.mayRefuse,undefined);
  assert.equal(sandForecast(other.state,home,false,true),'长按跑 5分');
  await go(other,'run se',shed,20);
});
