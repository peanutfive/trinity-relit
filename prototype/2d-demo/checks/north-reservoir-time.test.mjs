import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {sceneExits} from '../scene-manifest.js';

async function arriveAtNortheastCorner() {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state, 7);
  game.state.wear('watch');
  game.state.take('spade');
  for (const command of ['enter door','w','d','d','se','se','e']) {
    await game.processInput(command);
  }
  assert.equal(game.state.room, 'ne_ranch');
  return game;
}

async function walk(game, command, destination, cost) {
  const before = game.state.turns;
  const clock = desertClockView(game.state);
  await game.processInput(command);
  assert.equal(game.state.turns - before, cost, command);
  assert.equal(game.state.room, destination, command);
  assert.equal(game.state.dead, false, command);
  if (clock) assert.equal(desertClockView(game.state).seconds - clock.seconds, cost * 15);
  assert.ok(game.state.wearing('watch') && game.state.has('spade'));
}

test('从东北角经前院到北岸，沿风车长路折返，持物与同路走鹃在读档后仍能按时回到东北角', async () => {
  const game = await arriveAtNortheastCorner();
  await walk(game, 's', 'front_yard', 1);
  await walk(game, 'ne', 'north_reservoir', 1);
  await walk(game, 'se', 'under_windmill', 20);
  const restored = createPrologueSession();
  await restored.deserialize(game.serialize());
  assert.equal(roadrunnerView(restored.state).birdRoom, 'under_windmill');
  await walk(restored, 'nw', 'north_reservoir', 20);
  await walk(restored, 'sw', 'front_yard', 1);
  await walk(restored, 'n', 'ne_ranch', 1);
});

test('从东北角直走北岸往返各五分钟，重开读档并于长路上到时不会提前抵达', async () => {
  const game = await arriveAtNortheastCorner();
  await walk(game, 'e', 'north_reservoir', 20);
  const north = game.serialize();
  await walk(game, 'w', 'ne_ranch', 20);
  await game.deserialize(north);
  await walk(game, 'se', 'under_windmill', 20);
  while (desertClockView(game.state).seconds < 5 * 3600 + 25 * 60 + 15) {
    await walk(game, 'look', 'under_windmill', 1);
  }
  await game.processInput('nw');
  assert.equal(game.state.dead, true);
  assert.equal(game.state.room, 'under_windmill');
  assert.equal(roadrunnerView(game.state).birdRoom, 'under_windmill');
  assert.ok(game.state.has('spade'));
});

test('两岸及牧场五处库壁是免费阻挡，画面没有墙上出口，南岸楼梯仍用一回合抵达水库边缘', async () => {
  const game = await arriveAtNortheastCorner();
  async function wall(direction) {
    const start = game.state.room, messages = [];
    game.ui.text = text => messages.push(text);
    assert.equal(sceneExits(start, game.state).some(exit => exit.dir === direction), false);
    await walk(game, direction, start, 0);
    assert.ok(messages.join(' ').includes('The reservoir blocks your path.'));
  }
  await wall('se');
  await walk(game, 's', 'front_yard', 1);
  await wall('e');
  const yard = game.serialize();
  await walk(game, 'ne', 'north_reservoir', 1);
  await wall('s');
  await walk(game, 'se', 'under_windmill', 20);
  await wall('w');
  await game.deserialize(yard);
  await walk(game, 's', 'se_ranch', 1);
  await wall('ne');
  await walk(game, 'e', 'south_reservoir', 20);
  const bank = game.serialize();
  for (const command of ['n','u']) {
    await game.deserialize(bank);
    await walk(game, command, 'edge_reservoir', 1);
  }
});
