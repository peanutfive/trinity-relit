import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';

async function walk(game, command, destination, turns) {
  const before = game.state.turns;
  const clock = desertClockView(game.state);
  await game.processInput(command);
  assert.equal(game.state.room, destination, command);
  assert.equal(game.state.turns - before, turns, command);
  assert.equal(game.state.dead, false);
  if (clock) assert.equal(desertClockView(game.state).seconds - clock.seconds, turns * 15);
  assert.ok(game.state.has('spade'));
  assert.ok(game.state.wearing('watch'));
}

async function arriveAtFrontYard() {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet', roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state, 7);
  game.state.take('spade');
  game.state.wear('watch');
  for (const command of ['enter door', 'w', 'd', 'd']) await game.processInput(command);
  assert.equal(game.state.room, 'base_of_tower');
  await walk(game, 'se', 'shallow_crater', 20);
  await walk(game, 'se', 'nw_ranch', 20);
  await walk(game, 'e', 'ne_ranch', 20);
  await walk(game, 's', 'front_yard', 1);
  return game;
}

test('前院下南岸只走一拍，存读后可沿岸步行往返风车并回前院', async () => {
  const game = await arriveAtFrontYard();
  await walk(game, 'se', 'south_reservoir', 1);
  await walk(game, 'ne', 'under_windmill', 20);
  const restored = createPrologueSession();
  await restored.deserialize(game.serialize());
  assert.equal(roadrunnerView(restored.state).birdRoom, 'under_windmill');
  await walk(restored, 'sw', 'south_reservoir', 20);
  await walk(restored, 'nw', 'front_yard', 1);
});

test('东南角到南岸来回各五分钟，旧档缺失时钟仍按真实距离计回合', async () => {
  const game = await arriveAtFrontYard();
  const yard = game.serialize();
  await walk(game, 'se', 'south_reservoir', 1);
  await walk(game, 'w', 'se_ranch', 20);
  await walk(game, 'e', 'south_reservoir', 20);
  delete yard.state.counters.desert_clock_arrival_turn;
  await game.deserialize(yard);
  assert.equal(desertClockView(game.state), null);
  await walk(game, 's', 'se_ranch', 1);
  const start = game.state.turns;
  await walk(game, 'e', 'south_reservoir', 20);
  await walk(game, 'ne', 'under_windmill', 20);
  await walk(game, 'sw', 'south_reservoir', 20);
  await walk(game, 'w', 'se_ranch', 20);
  assert.equal(game.state.turns - start, 80);
  assert.equal(desertClockView(game.state), null);
});

test('从风车返回南岸途中到时则不进目的地，走鹃和所携物仍在原处', async () => {
  const game = await arriveAtFrontYard();
  await walk(game, 's', 'se_ranch', 1);
  await walk(game, 'e', 'south_reservoir', 20);
  await walk(game, 'ne', 'under_windmill', 20);
  const lateDeparture = 5 * 3600 + 25 * 60 + 15;
  while (desertClockView(game.state).seconds < lateDeparture) {
    await walk(game, 'look', 'under_windmill', 1);
  }
  assert.equal(desertClockView(game.state).seconds, lateDeparture);
  await game.processInput('sw');
  assert.ok(game.state.dead);
  assert.equal(game.state.room, 'under_windmill');
  assert.equal(roadrunnerView(game.state).birdRoom, 'under_windmill');
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
});
