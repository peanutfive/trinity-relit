import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {buildChapterMap} from '../chapter-map.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SOUTH_OF_TOWER as south} from '../south-tower-story.js';

const base='base_of_tower',crater='shallow_crater',legacy='desert_5';
async function atBase(){
  const game=createPrologueSession(),lines=[];
  game.ui.text=line=>lines.push(line);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=game.state;s.take('spade');s.wear('watch');
  s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  async function go(command,room,cost=1){
    lines.length=0;const before=game.state.turns;
    await game.processInput(command);
    assert.equal(game.state.room,room,command);
    assert.equal(game.state.turns-before,cost,command);
    assert.ok(!game.state.dead,command);
    return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');await go('d','tower_landing');await go('d',base);
  return {game,go};
}

function westOnMap(game){
  const scenes=Object.fromEntries([legacy,crater,south].map(id=>[id,{chapter:'desert'}]));
  const model=buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'});
  return model.edges.filter(edge=>edge.from===crater&&edge.direction==='w').map(edge=>edge.to);
}

test('从塔脚走南方公路，五条已绘路线双向各走五分钟；观塔、看路及分辨远山各用一拍',async()=>{
  const {game,go}=await atBase();
  await go('s',south,20);
  assert.match(await go('look north',south),/see the tower/);
  assert.match(await go('向南看',south),/see the south road/);
  assert.match(await go('look east',south),/see the desert/);
  assert.match(await go('examine road',south),/north towards the tower/);
  assert.match(await go('examine mountains',south),/eastern horizon/);
  assert.match(await go('examine crater',south,0),/can't see any crater/);
  const road=game.serialize();
  for(const [direction,destination,back] of [
    ['n',base,'s'],['ne','east_of_tower','sw'],['e',crater,'w'],['w','sw_of_tower','e'],['nw','west_of_tower','se'],
  ]){
    await game.deserialize(road);const before=desertClockView(game.state).seconds;
    await go(direction,destination,20);
    await game.deserialize(game.serialize());
    await go(back,south,20);
    assert.equal(desertClockView(game.state).seconds,before+600);
    assert.ok(game.state.has('spade')&&roadrunnerView(game.state).visible);
  }
});

test('老浅坑存档沿旧西路往返，经正式地点再进入浅坑后走原版塔南；手持物与地图均可恢复',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  assert.equal(game.state.cnt('crater_west_route'),2);
  await go('w',legacy);await go('e',crater);
  assert.equal(game.state.cnt('crater_west_route'),2);
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[legacy]);
  await go('nw',base,20);
  assert.equal(game.state.cnt('crater_west_route'),1);
  assert.deepEqual(westOnMap(game),[]); // The newly valid tower-side destination is still undiscovered.
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[]);
  await go('se',crater,20);
  assert.equal(game.state.cnt('crater_west_route'),1);
  await go('w',south,20);await go('e',crater,20);
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[south]);
  assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
});

test('旧塔脚存档查看浅坑地图不套用旧西路，之后正常抵达与图中方向一致',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);await go('e','desert_6');await go('w',crater);await go('w',legacy);
  await go('e',crater);await go('nw',base,20);
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  assert.equal(game.state.counters.crater_west_route,undefined);
  assert.deepEqual(westOnMap(game),[]); // Only the old west-side room was visited.
  await go('se',crater,20);await go('w',south,20);
  assert.deepEqual(westOnMap(game),[south]);
});

test('在旧东侧沙地保存后西行能接续旧西路，旧版浅坑档未探索的目的地继续隐藏',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);await go('e','desert_6');
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  await go('w',crater);
  assert.deepEqual(westOnMap(game),[]);
  await go('w',legacy);
  assert.equal(game.state.cnt('crater_west_route'),2);
  assert.deepEqual(westOnMap(game),[legacy]);
  await game.deserialize(game.serialize());
  await go('e',crater);assert.deepEqual(westOnMap(game),[legacy]);
});
