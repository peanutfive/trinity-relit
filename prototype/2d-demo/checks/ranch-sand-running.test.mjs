import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection, runningText} from '../ranch-running.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';

async function tower() {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet', roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state, 7);
  game.state.take('spade');
  game.state.wear('watch');
  for (const command of ['enter door','w','d','d']) await game.processInput(command);
  assert.equal(game.state.room,'base_of_tower');
  return game;
}

async function cross(game, command, destination, cost) {
  const start = game.state.turns, clock = desertClockView(game.state), output = [];
  game.ui.text = text => output.push(text);
  await game.processInput(command);
  assert.equal(game.state.dead,false);
  assert.equal(game.state.room,destination,command);
  assert.equal(game.state.turns - start,cost,command);
  assert.equal(desertClockView(game.state).seconds - clock.seconds,cost * 15,command);
  assert.equal(game.state.chapter, destination === flat || destination === 'shallow_crater' ? 'desert' : 'ranch');
  assert.equal(output.includes(runningText),command.startsWith('run '));
  assert.equal(roadrunnerView(game.state).birdRoom, destination);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
}

for (const [corner, outbound, back] of [
  ['nw_ranch',['w','sw'],['e','ne']],
  ['sw_ranch',['s','sw','w','nw'],['n','ne','e','se']],
]) {
  test(corner + ' 每个入口跑入荒地用十拍，独立读档后各确定方向跑回二十拍，徒步往返仍是二十与三十', async () => {
    const game = await tower();
    await cross(game,'run se','shallow_crater',10);
    await cross(game,'run se','nw_ranch',10);
    if (corner === 'sw_ranch') await cross(game,'run s',corner,10);
    const source = game.serialize();
    for (const leave of outbound) {
      await game.deserialize(source);
      assert.ok(canRunRanchDirection(game.state,game.currentRoom(),leave));
      await cross(game,'run ' + leave,flat,10);
      const sandSave = game.serialize();
      for (const direction of back) {
        const restored = createPrologueSession();
        await restored.deserialize(sandSave);
        assert.ok(canRunRanchDirection(restored.state,restored.currentRoom(),direction));
        await cross(restored,'run ' + direction,corner,20);
      }
      await game.deserialize(source);
      await cross(game,leave,flat,20);
      await cross(game,back[0],corner,30);
    }
  });
}

test('浅坑来向的荒地东行可跑向牧场，预览保持随机数与进度', async t => {
  const game = await tower();
  await cross(game,'run se','shallow_crater',10);
  await cross(game,'s',flat,20);
  const original = game.serialize();
  const random = t.mock.method(Math,'random',() => .99);
  assert.ok(game.currentRoom().exits(game.state).e.possibleTargets.includes('sw_ranch'));
  assert.ok(canRunRanchDirection(game.state,game.currentRoom(),'e'));
  assert.equal(random.mock.callCount(),0);
  assert.deepEqual(game.serialize().state,original.state);
  await cross(game,'run east','sw_ranch',20);
  assert.equal(game.state.chapter,'ranch');
});
