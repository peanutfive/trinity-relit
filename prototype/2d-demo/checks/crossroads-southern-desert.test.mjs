import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {SOUTHERN_DESERT as sand,DESERT_CROSSROADS as crossroads,CROSSROADS_SOUTHERN_DESERT as flat} from '../south-desert-story.js';

async function reachSand(){
  const game=await atTower();
  await go(game,'sw','sw_of_tower',20);
  await go(game,'w',sand,20);
  return game;
}

test('南面荒地南行两种实走结果，北返会清除来路，读档看图保留分歧',async t=>{
  const game=await reachSand(),draw=t.mock.method(Math,'random',()=>0);
  const saved=game.serialize();
  for(const [index,target] of [flat,crossroads].entries()){
    for(const running of [false,true]){
      const fork=await restore(saved);
      draw.mock.mockImplementation(()=>index*0.99);
      const count=draw.mock.callCount();
      assert.deepEqual(fork.currentRoom().exits(fork.state).s.possibleTargets,[flat,crossroads]);
      assert.equal(draw.mock.callCount(),count);
      await go(fork,running?'run s':'s',target,running?20:30);
      if(target===flat){
        const returned=await restore(fork.serialize());
        await go(returned,running?'run n':'n',sand,running?20:30);
        const view=returned.currentRoom().exits(returned.state);
        assert.deepEqual(view.e.possibleTargets,['tower_southwest_road','sw_of_tower']);
        assert.deepEqual(view.s.possibleTargets,[flat,crossroads]);
        assert.equal(returned.state.counters.southern_desert_origin,0);
      }
    }
  }
});

test('灰色晨光、地平线与鸟随行；五个荒漠边界走跑皆免费',async t=>{
  const game=await reachSand();
  t.mock.method(Math,'random',()=>0);
  await go(game,'run s',flat,20);
  const lines=[];game.ui.text=line=>lines.push(line);
  for(const [cmd,match,cost] of [['look',/gray light of dawn/,1],['look e',/see the desert/,1],
    ['listen',/hear anything unusual/,1],['examine tower',/gray finger/,1],
    ['examine mountains',/eastern horizon/,1],['examine road',/gray light of dawn/,1],
    ['examine foothills',/see any foothills/,0]]){
    lines.length=0;await go(game,cmd,flat,cost);assert.match(lines.join(' '),match);
  }
  for(const heading of ['se','s','sw','w','nw'])for(const prefix of ['','run ']){
    lines.length=0;await go(game,prefix+heading,flat,0);assert.match(lines.join(' '),/desert/i);
  }
});
test('南行途中截止仍在出发地，未知来向不会冒出新路线',async()=>{
  const game=await reachSand(),old=game.serialize();delete old.state.counters.southern_desert_origin;
  const legacy=await restore(old);assert.equal(legacy.currentRoom().exits(legacy.state).s,undefined);
  assert.ok(legacy.currentRoom().exits(legacy.state).se);
  while(desertClockView(game.state).seconds<5*3600+25*60+15)await game.processInput('look');
  await game.processInput('run s');assert.equal(game.state.dead,true);
  assert.equal(game.state.room,sand);assert.equal(game.state.visited.has(flat),false);
});
