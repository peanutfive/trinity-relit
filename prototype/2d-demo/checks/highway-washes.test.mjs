import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {isSegmentWalkable,exitDistance,findPath,pointInPolygon} from '../world.js';
import {easternHighwayOrigin} from '../highway-desert-story.js';
import {sandApproach,sandForecast,needsSprint,ranchClue} from '../ranch-exploration.js';

const flat='highway_eastern_desert',crater='shallow_crater',south='south_of_tower';
const highway='tower_south_highway',fork='tower_far_south_highway';
const exit=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);

test('浅坑两沟的远点落在干沟内，去程和回程分别按二十拍和三十拍估时',async()=>{
  for(const [out,xy] of [['s',[252,283]],['sw',[42,283]]]){
    const g=await atTower();
    await go(g,'run se',crater,10);
    const s=g.state,way=exit(s,out);
    const scene=SCENES[crater],start={x:285,y:118};
    assert.ok(pointInPolygon(...xy,scene.exitPointerPolygons[out]));
    const p=sandApproach(crater,way,start,{x:xy[0],y:xy[1]});
    assert.ok(exitDistance(way,p)>way.radius);
    assert.ok(isSegmentWalkable(scene,p,way));
    assert.ok(findPath(scene,start,p).length);
    assert.equal(sandApproach(crater,way,p),null);
    const turns=s.turns;
    for(const [budget,re] of [[50,/步行 5分/],[49,/至少跑一程/],[39,/来回都得赶路/],[30,/来回都得赶路/],
      [29,/来不及折返/],[19,/只够跑去/],[9,/赶路也来不及/]]){
      s.turns=s.counters.desert_clock_arrival_turn+124-budget;
      assert.match(sandForecast(s,way,false,false),re);
      assert.equal(needsSprint(s,way),(budget>=10 && budget<20) || (budget>=30 && budget<40));
    }
    s.turns=turns;
    await go(g,'run '+out,flat,10);
    await g.deserialize(g.serialize());
    assert.equal(easternHighwayOrigin(g.state),crater);
    assert.match(ranchClue(g.state),/北或东北.*浅坑/);
    for(const dir of ['n','ne']){
      const back=exit(g.state,dir);
      assert.equal(back.target,crater);
      assert.equal(sandForecast(g.state,back,false,false),'步行 7分30秒');
      assert.match(sandForecast(g.state,back,false,true),/长按跑 5分/);
    }
    await go(g,out==='s'?'run ne':'run n',crater,20);
  }
});

test('重新从公路入荒地，旧档的浅坑提示不再出现，辨向和读表都不抽取去向',async t=>{
  const g=await atTower();
  await go(g,'run se',crater,10);
  await go(g,'run s',flat,10);
  await go(g,'run w',highway,20);
  await go(g,'run e',flat,10);
  await g.deserialize(g.serialize());
  const s=g.state;
  t.mock.method(Math,'random',()=>assert.fail('不能预选分岔'));
  const before=s.serialize();
  assert.equal(easternHighwayOrigin(s),highway);
  assert.doesNotMatch(ranchClue(s),/浅坑/);
  for(const d of ['n','ne'])assert.match(sandForecast(s,exit(s,d),false,false),/去向不定/);
  for(const d of ['w','sw','nw'])assert.equal(exit(s,d).target,highway);
  assert.deepEqual(s.serialize(),before);
  s.take('watch');
  assert.equal(sandForecast(s,exit(s,'ne'),false,true),'去向不定');
  delete s.counters.eastern_highway_desert_origin;
  assert.doesNotMatch(ranchClue(s),/能回到|赶路|浅坑/);
});

test('从塔南到公路岔口的五个入口，初点探路，再次点击才进入；西侧返程依来路变化',async()=>{
  for(const [room,dirs,back] of [[south,['se'],['nw']],[highway,['ne','e','se'],['nw','w','sw']],[fork,['ne'],['sw']]]){
    const g=await atTower();
    await go(g,'run s',south,10);
    if(room!==south)await go(g,'run s',highway,10);
    if(room===fork)await go(g,'run s',fork,10);
    const at=g.serialize();
    for(const dir of dirs){
      await g.deserialize(at);
      const e=exit(g.state,dir),scene=SCENES[room];
      const p=sandApproach(room,e,{x:200,y:193},e);
      assert.ok(pointInPolygon(e.x,e.y,scene.exitPointerPolygons[dir]));
      assert.ok(isSegmentWalkable(scene,p,e));
      assert.equal(sandApproach(room,e,p),null);
      await go(g,'run '+dir,flat,10);
      assert.equal(easternHighwayOrigin(g.state),room);
      for(const d of back){
        const way=exit(g.state,d);
        assert.equal(way.target,room);
        assert.ok(!way.possibleTargets);
        assert.equal(sandForecast(g.state,way,true,false),'跑 5分');
      }
      if(room!==highway)assert.match(sandForecast(g.state,exit(g.state,room===fork?'nw':'sw'),true,false),/去向不定/);
    }
  }
});
