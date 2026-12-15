import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';

const southern='ranch_foothills',eastern='tower_eastern_foothills';
async function arrive() {
  const game=createPrologueSession();await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.take('spade');game.state.wear('watch');game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state,7);
  for(const cmd of ['enter door','w','d','d','run se','run se','n'])await game.processInput(cmd);
  assert.equal(game.state.room,southern);assert.equal(game.currentRoom().exits(game.state).sw.to,'nw_ranch');
  const before=game.state.turns;await game.processInput('n');
  assert.equal(game.state.room,eastern);assert.equal(game.state.turns-before,30);
  return game;
}
test('两麓徒步三十拍，东面山麓向南可能折回或抵塔东北，仅在抵达时改写山麓来向',async t=>{
  const game=await arrive(),saved=game.serialize();
  for(const [draw,target] of [[0,southern],[.99,'ne_of_tower']]){
    const restored=createPrologueSession();await restored.deserialize(saved);
    const start=desertClockView(restored.state).seconds;
    const rng=t.mock.method(Math,'random',()=>draw);
    const exits=restored.currentRoom().exits(restored.state);
    assert.deepEqual(exits.s.possibleTargets,[southern,'ne_of_tower']);
    assert.deepEqual(exits.sw.possibleTargets,['north_of_tower','ne_of_tower']);
    assert.equal(rng.mock.callCount(),0);
    try{await restored.processInput('s');}finally{rng.mock.restore();}
    assert.equal(restored.state.room,target);assert.equal(restored.state.turns-saved.state.turns,30);
    assert.equal(desertClockView(restored.state).seconds-start,450);
    assert.ok(restored.state.has('spade') && restored.state.wearing('watch'));
    assert.equal(roadrunnerView(restored.state).birdRoom,target);
    assert.equal(restored.state.cnt('ranch_foothills_origin'),target===southern?2:1);
    if(target===southern){
      assert.deepEqual(restored.currentRoom().exits(restored.state).sw.possibleTargets,['north_reservoir','ne_ranch']);
      assert.deepEqual(restored.currentRoom().exits(restored.state).s.possibleTargets,['southern_foothills','north_reservoir']);
    }
  }
});
test('南行途中到时留在东面山麓，不提前写入一次新的山麓来向',async()=>{
  const game=await arrive();
  while(desertClockView(game.state).seconds<5*3600+23*60)await game.processInput('look');
  await game.processInput('s');assert.ok(game.state.dead);assert.equal(game.state.room,eastern);
  assert.equal(game.state.cnt('ranch_foothills_origin'),1);
});

test('旧档遗漏东面山麓来源或来源无效时，南路保持关闭',async()=>{
  const game=await arrive();
  const counters=game.state.counters;
  delete counters.eastern_foothills_origin;
  assert.equal(game.currentRoom().exits(game.state).s,undefined);
  for(const invalid of [-1,5,'1']){
    counters.eastern_foothills_origin=invalid;
    assert.equal(game.currentRoom().exits(game.state).s,undefined);
  }
});
