import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {buildChapterMap} from '../chapter-map.js';
import {DESERT_ROOMS} from '../shack-story.js';

const crater='shallow_crater', hills='ranch_foothills',oldEast='desert_6',tower='base_of_tower';
const scenes=Object.fromEntries([crater,hills,oldEast,tower].map(id=>[id,{chapter:'desert'}]));
function eastOnMap(game){
  const chart=buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'});
  return chart.edges.filter(edge=>edge.from===crater&&edge.direction==='e').map(edge=>edge.to);
}
async function initial() {
  const game=createPrologueSession();
  await game.transitionChapter({to:'desert',roomCandidates:[tower]});
  game.state.take('spade');game.state.wear('watch');await game.processInput('se');
  return game;
}
test('从塔脚来到浅坑走东口，未访问的山麓不出现在地图上，抵达后地图、实际往返与读档一致',async()=>{
  const game=await initial();assert.deepEqual(eastOnMap(game),[]);
  await game.processInput('e');assert.equal(game.state.room,hills);
  assert.deepEqual(eastOnMap(game),[hills]);
  await game.deserialize(game.serialize());await game.processInput('w');assert.equal(game.state.room,crater);
  assert.deepEqual(eastOnMap(game),[hills]);
  assert.equal(game.state.visited.has(oldEast),false);
});
test('含旧图区访问记录的玩家回到现代塔脚仍可从浅坑向东进入旧区，也可向东北访问真实山麓',async()=>{
  const game=await initial(),snapshot=game.serialize();
  delete snapshot.state.counters.crater_west_route;await game.deserialize(snapshot);
  await game.processInput('e');assert.equal(game.state.room,oldEast);
  await game.processInput('w');await game.processInput('nw');assert.equal(game.state.room,tower);
  const restored=createPrologueSession();await restored.deserialize(game.serialize());
  assert.deepEqual(eastOnMap(restored),[oldEast]);await restored.processInput('se');
  assert.equal(restored.currentRoom().exits(restored.state).w.to,'south_of_tower');
  await restored.processInput('ne');assert.equal(restored.state.room,hills);
  await restored.processInput('w');assert.equal(restored.state.room,crater);
  assert.deepEqual(eastOnMap(restored),[oldEast]);
  await restored.processInput('e');assert.equal(restored.state.room,oldEast);
  await restored.processInput('w');await restored.processInput('w');assert.equal(restored.state.room,'desert_5');
  assert.ok(restored.state.has('spade')&&restored.state.wearing('watch'));
});

test('旧浅坑档先向东北进山再保存，回浅坑时仍能首次走正东旧路',async()=>{
  const game=await initial(),snapshot=game.serialize();
  delete snapshot.state.counters.crater_west_route;
  await game.deserialize(snapshot);
  await game.processInput('ne');
  assert.equal(game.state.room,hills);
  const restored=createPrologueSession();
  await restored.deserialize(game.serialize());
  await restored.processInput('w');
  assert.equal(restored.state.room,crater);
  assert.equal(restored.currentRoom().exits(restored.state).w.to,'south_of_tower');
  assert.deepEqual(eastOnMap(restored),[]);
  await restored.processInput('e');
  assert.equal(restored.state.room,oldEast);
  assert.deepEqual(eastOnMap(restored),[oldEast]);
});
