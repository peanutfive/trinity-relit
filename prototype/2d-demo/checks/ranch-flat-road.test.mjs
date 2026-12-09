import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';

const ranch='nw_ranch',crater='shallow_crater';
async function walkToCorner(){
  const game=createPrologueSession();game.ui.text=()=>{};
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.wear('watch');game.state.take('spade');
  for(const cmd of ['enter door','w','d','d','se','se'])await game.processInput(cmd);
  assert.equal(game.state.room,ranch);assert.equal(game.state.chapter,'ranch');
  return game;
}
test('牧场西北从西或西南出发，重开荒地存档从东或东北回牧场，携物、走鹃及地方时钟均接续',async()=>{
  const game=await walkToCorner(),source=game.serialize(),start=desertClockView(game.state).seconds;
  for(const leave of ['w','sw']){
    await game.deserialize(source);await game.processInput(leave);
    assert.equal(game.state.room,flat);assert.equal(game.currentRoom().cn,'公路东侧荒地');
    assert.equal(game.state.chapter,'desert');assert.equal(game.state.turns,source.state.turns+20);
    assert.equal(desertClockView(game.state).seconds,start+300);
    const exits=game.currentRoom().exits(game.state);assert.equal(exits.n,undefined);
    assert.equal(exits.e.to,ranch);assert.equal(exits.ne.to,ranch);
    const sandboxSave=game.serialize();
    for(const back of ['e','ne']){
      // Open the serialized state in a fresh game instance before each return.
      const restored=createPrologueSession();await restored.deserialize(sandboxSave);
      assert.equal(restored.state.chapter,'desert');
      await restored.processInput(back);
      assert.equal(restored.state.room,ranch);assert.equal(restored.state.chapter,'ranch');assert.equal(restored.state.turns,source.state.turns+50);
      assert.equal(desertClockView(restored.state).seconds,start+750);
      assert.equal(restored.state.dead,false);assert.ok(restored.state.has('spade'));
      assert.equal(roadrunnerView(restored.state).birdRoom,ranch);
      await restored.processInput('nw');assert.equal(restored.state.room,crater);assert.equal(restored.state.chapter,'desert');
    }
  }
});

test('两地来向仅在抵达时写入：上路前只剩十五秒时仍在原章节，恢复旧牧场档可正常补入荒地',async t=>{
  const game=await walkToCorner(),early=game.serialize();
  await game.processInput('w');const flatSave=game.serialize();
  for(const [save,command] of [[early,'sw'],[flatSave,'ne']]){
    await game.deserialize(save);
    const prev=game.state.counters.eastern_highway_desert_origin;
    while(desertClockView(game.state).seconds<5*3600+29*60+45)await game.processInput('look');
    assert.equal(game.state.dead,false);
    const activation=t.mock.method(game,'activateChapter');
    await game.processInput(command);assert.equal(game.state.dead,true);
    assert.equal(activation.mock.callCount(),0);activation.mock.restore();
    assert.equal(game.state.room,save.state.room);assert.equal(game.state.chapter,save.state.chapter);
    assert.equal(game.state.counters.eastern_highway_desert_origin,prev);
    assert.equal(roadrunnerView(game.state).birdRoom,save.state.room);
  }
  const old=structuredClone(early);delete old.state.counters.desert_clock_arrival_turn;
  const restored=createPrologueSession();await restored.deserialize(old);
  await restored.processInput('sw');assert.equal(restored.state.room,flat);assert.equal(restored.state.chapter,'desert');
  assert.equal(desertClockView(restored.state),null);
  await restored.processInput('ne');assert.equal(restored.state.room,ranch);assert.equal(restored.state.chapter,'ranch');
});
