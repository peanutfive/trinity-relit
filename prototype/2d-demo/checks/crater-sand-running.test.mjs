import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';

test('浅坑两个沙径可跑入，独立读档后向北或东北跑返，徒步耗时保留，其他来向混合出口仍不可跑', async () => {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state,7);
  game.state.take('spade');
  game.state.wear('watch');
  for (const cmd of ['enter door','w','d','d','run se']) await game.processInput(cmd);
  const crater = 'shallow_crater', starting = game.serialize();
  assert.equal(game.state.room,crater);
  async function cross(session,cmd,dest,cost) {
    const before = session.state.turns, time = desertClockView(session.state).seconds;
    await session.processInput(cmd);
    assert.equal(session.state.dead,false);
    assert.equal(session.state.room,dest,cmd);
    assert.equal(session.state.turns-before,cost,cmd);
    assert.equal(desertClockView(session.state).seconds-time,cost*15);
    assert.ok(session.state.has('spade') && session.state.wearing('watch'));
    assert.equal(roadrunnerView(session.state).birdRoom,dest);
  }
  for (const direction of ['s','sw']) {
    await game.deserialize(starting);
    await cross(game,'run '+direction,flat,10);
    const sand = game.serialize();
    for (const back of ['n','ne']) {
      const restored = createPrologueSession();
      await restored.deserialize(sand);
      assert.ok(canRunRanchDirection(restored.state,restored.currentRoom(),back));
      await cross(restored,'run '+back,crater,20);
    }
    await game.deserialize(starting);
    await cross(game,direction,flat,20);
    await cross(game,'ne',crater,30);
  }
  await game.deserialize(starting);
  await cross(game,'run se','nw_ranch',10);
  await cross(game,'run w',flat,10);
  assert.deepEqual(game.currentRoom().exits(game.state).n.possibleTargets,[crater,'sw_ranch']);
  assert.equal(canRunRanchDirection(game.state,game.currentRoom(),'n'),false);
  const before = game.serialize().state;
  await game.processInput('run n');
  assert.deepEqual(game.serialize().state,before);
});
