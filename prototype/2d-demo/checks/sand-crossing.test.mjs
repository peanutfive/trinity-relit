import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {tracklessDesertRefusal} from '../south-desert-story.js';

const east='tower_eastern_desert',north='tower_northern_desert',west='tower_southwest_desert';
const hills='tower_eastern_foothills',inner='tower_nw_road',outer='tower_outer_road';
const n='north_of_tower',ne='ne_of_tower',nw='nw_of_tower';
const modes=[['run ',20],['walk ',30]];
async function approach(path,room){
  const g=await atTower();
  for(const step of path.split(' '))await g.processInput('run '+step);
  assert.equal(g.state.room,room);
  return g.serialize();
}

test('东面山麓和东侧荒地来回各二十或三十拍，越过沙地清除两地旧来向',async()=>{
  for(const [path,from,dir,to,back] of [['n n',east,'e',hills,'w'],['n ne',hills,'w',east,'e'],['ne n',hills,'w',east,'e']]){
    const start=await approach(path,from);
    for(const [pace,cost] of modes){
      const game=await restore(start);
      await go(game,pace+dir,to,cost);
      await game.deserialize(game.serialize());
      await go(game,pace+back,from,cost);
      assert.equal(game.state.counters.eastern_desert_origin,0);
      assert.equal(game.state.counters.eastern_foothills_origin,0);
    }
  }
});

test('东侧荒地按来向保留分岔，查询地图和方向不会提前选择落点',async t=>{
  const draw=t.mock.method(Math,'random',()=>.99);
  for(const [path,branches] of [
    ['n n',['sw','w']],['ne nw',['s','sw','w']],['nw n',['se','w']],
    ['nw nw e',['se']],['nw nw nw e',['se','s']],
    ['n ne w',['se','s','sw','w']],['n n w e',['se','s','sw','w']],
  ]){
    draw.mock.mockImplementation(()=>.99);
    const start=await approach(path,east);
    if(path==='n n w e')assert.ok(start.state.visited.includes(north));
    for(const [dir,targets] of Object.entries({se:[n,ne],s:[n,nw],sw:[inner,nw],w:[outer,north]})){
      const game=await restore(start),calls=draw.mock.callCount();
      const exit=game.currentRoom().exits(game.state)[dir];
      assert.equal(!!exit.possibleTargets,branches.includes(dir));
      assert.ok(canRunRanchDirection(game.state,game.currentRoom(),dir));
      assert.equal(draw.mock.callCount(),calls);
      if(!branches.includes(dir))continue;
      assert.deepEqual(exit.possibleTargets,targets);
      for(const [i,target] of targets.entries())for(const [pace,cost] of modes){
        const copy=await restore(start);
        draw.mock.mockImplementation(()=>i*.99);
        await go(copy,pace+dir,target,cost);
        if(target===north)assert.equal(copy.state.counters.northern_desert_from_road,0);
      }
    }
  }
});

test('外侧公路两处入口到北面荒地快跑十拍，东西两片荒地来时不误返公路',async t=>{
  const road=await approach('nw nw nw',outer);
  const draw=t.mock.method(Math,'random',()=>.99);
  for(const [pace,cost] of modes){
    for(const dir of ['n','w']){
      const game=await restore(road);
      await go(game,pace+dir,north,cost-10);
      const saved=game.serialize();
      assert.equal(saved.state.counters.northern_desert_from_road,1);
      for(const back of ['e','s','se']){
        const copy=await restore(saved);
        await go(copy,pace+back,back==='se'?west:outer,cost);
        if(back!=='se')continue;
        assert.equal(copy.state.counters.southwest_desert_origin,0);
        for(const [value,target] of [[0,outer],[.99,north]]){
          const direct=await restore(copy.serialize());
          draw.mock.mockImplementation(()=>value);
          await go(direct,pace+'n',target,cost);
          assert.equal(direct.state.counters.northern_desert_from_road,value===0?1:0);
        }
      }
    }
    for(const path of ['n n w','w w n']){
      const saved=await approach(path,north);
      for(const exit of ['e','s','se']){
        const copy=await restore(saved);
        await go(copy,pace+exit,exit==='e'?east:west,cost);
      }
    }
  }
});

test('北面荒地试探五个无路方位不耗时，不丢失公路来向',async()=>{
  const game=await restore(await approach('nw nw nw n',north));
  for(const dir of ['n','ne','nw','sw','w'])for(const [pace] of modes){
    const lines=[],expected=tracklessDesertRefusal(game.state);
    game.ui.text=text=>lines.push(text);
    await go(game,pace+dir,north,0);
    assert.ok(lines.includes(expected));
  }
  await go(game,'run e',outer,20);
});

test('荒地赶路途中到时，目的地未访问且不清除来向',async t=>{
  t.mock.method(Math,'random',()=>.99);
  const game=await restore(await approach('n n',east));
  while(desertClockView(game.state).seconds<5*3600+25*60+15)await game.processInput('look');
  const saved=game.serialize();
  for(const [dir,to] of [['w',north],['e',hills]]){
    const copy=await restore(saved);
    await copy.processInput('run '+dir);
    assert.ok(copy.state.dead);
    assert.equal(copy.state.room,east);
    assert.equal(copy.state.visited.has(to),false);
    assert.equal(copy.state.counters.eastern_desert_origin,4);
  }
});
