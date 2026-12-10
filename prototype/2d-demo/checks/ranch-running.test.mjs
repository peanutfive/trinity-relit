import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection, runningText} from '../ranch-running.js';

async function arriveAtTower() {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet', roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state, 7);
  game.state.take('spade');
  game.state.wear('watch');
  for (const command of ['enter door','w','d','d']) await game.processInput(command);
  assert.equal(game.state.room, 'base_of_tower');
  return game;
}

async function travel(game, command, target, cost, running = false) {
  const messages = [], clock = desertClockView(game.state), before = game.state.turns;
  game.ui.text = text => messages.push(text);
  await game.processInput(command);
  assert.equal(game.state.room, target, command);
  assert.equal(game.state.turns - before, cost, command);
  if (clock) assert.equal(desertClockView(game.state).seconds - clock.seconds, cost * 15, command);
  assert.equal(messages.includes(runningText), running && cost > 1, command);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
  assert.equal(game.state.dead, false);
  return messages.join(' ');
}

test('跑过浅坑与牧场边界，从两岸绕行风车，短路一拍，普通返回仍走二十拍', async () => {
  const game = await arriveAtTower();
  await travel(game,'run southeast','shallow_crater',10,true);
  await travel(game,'向东南跑','nw_ranch',10,true);
  assert.equal(game.state.chapter,'ranch');
  await travel(game,'run e','ne_ranch',10,true);
  const corner = game.serialize();
  for (const [command, target, turns] of [
    ['run s','front_yard',1], ['run s','se_ranch',1], ['run e','south_reservoir',10],
    ['跑向东北','under_windmill',10], ['run sw','south_reservoir',10], ['run w','se_ranch',10],
  ]) await travel(game,command,target,turns,true);
  assert.equal(roadrunnerView(game.state).birdRoom,'se_ranch');
  const restored = createPrologueSession();
  await restored.deserialize(corner);
  await travel(restored,'run e','north_reservoir',10,true);
  await travel(restored,'run se','under_windmill',10,true);
  await travel(restored,'nw','north_reservoir',20);
  await travel(restored,'run w','ne_ranch',10,true);
  await travel(restored,'run w','nw_ranch',10,true);
  await travel(restored,'run nw','shallow_crater',10,true);
  assert.equal(restored.state.chapter,'desert');
});

test('沿西南围墙绕入东南荒地后读档，入荒地十拍，沿实际来路返回二十拍，撞墙免费', async t => {
  const game = await arriveAtTower();
  for (const [cmd, target] of [
    ['se','shallow_crater'], ['se','nw_ranch'], ['s','sw_ranch'], ['e','se_ranch'],
  ]) await travel(game,'run ' + cmd,target,10,true);
  const blocked = await travel(game,'run ne','se_ranch',0);
  assert.match(blocked,/The reservoir blocks your path/);
  await travel(game,'run sw','highway_eastern_desert',10,true);
  assert.equal(game.state.chapter,'desert');
  const saved = game.serialize();
  const restored = createPrologueSession();
  await restored.deserialize(saved);
  const draw = t.mock.method(Math,'random');
  assert.equal(canRunRanchDirection(restored.state,restored.currentRoom(),'n'),false);
  assert.equal(canRunRanchDirection(restored.state,restored.currentRoom(),'ne'),true);
  assert.equal(draw.mock.callCount(),0);
  assert.deepEqual(restored.serialize().state,saved.state);
  draw.mock.restore();
  await travel(restored,'run northeast','se_ranch',20,true);
  assert.equal(restored.state.chapter,'ranch');
  assert.equal(roadrunnerView(restored.state).birdRoom,'se_ranch');
});

test('跑步意图只属于单次已证实的出行，未接入处和垂直方向不动、不收费', async () => {
  const game = await arriveAtTower();
  for (const input of ['run u','run n','run inventory','run','run se now']) {
    await travel(game,input,'base_of_tower',0);
  }
  await travel(game,'se','shallow_crater',20);
  await travel(game,'run nw','base_of_tower',10,true);
  await travel(game,'se','shallow_crater',20);
});

test('同一跑步按十拍截断，在最后一刻抵达才记录换章，晚十五秒则留在浅坑', async () => {
  const game = await arriveAtTower();
  await travel(game,'run se','shallow_crater',10,true);
  while (desertClockView(game.state).seconds < 5 * 3600 + 27 * 60 + 30) {
    await game.processInput('look');
  }
  const exact = game.serialize();
  await game.processInput('run se');
  assert.equal(game.state.dead,true);
  assert.equal(game.state.room,'nw_ranch');
  assert.equal(game.state.chapter,'ranch');
  await game.deserialize(exact);
  await game.processInput('look');
  await game.processInput('run se');
  assert.equal(game.state.dead,true);
  assert.equal(game.state.room,'shallow_crater');
  assert.equal(game.state.chapter,'desert');
  assert.equal(roadrunnerView(game.state).birdRoom,'shallow_crater');
});
