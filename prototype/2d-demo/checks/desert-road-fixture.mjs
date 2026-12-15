import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';

export async function atTower(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  assert.equal(game.state.room,'base_of_tower');
  return game;
}
export async function restore(save){
  const game=createPrologueSession();await game.deserialize(save);return game;
}
export async function go(game,cmd,target,cost){
  const before=game.state.turns,clock=desertClockView(game.state).seconds;
  const spade=game.state.itemAt('spade');
  assert.ok(game.state.has('spade')||spade==='underwater');
  await game.processInput(cmd);
  assert.equal(game.state.room,target,cmd);assert.equal(game.state.dead,false);
  assert.equal(game.state.turns-before,cost);
  assert.equal(desertClockView(game.state).seconds-clock,cost*15);
  assert.equal(game.state.itemAt('spade'),spade);
  assert.ok(game.state.wearing('watch'));
  assert.equal(roadrunnerView(game.state).birdRoom,target);
}

export async function retrieveGlasses(){
  const game=await atTower();
  // The fixture supplies the underwater light. The fall, dive and pickup
  // run through normal actions and the session owns the item location.
  game.state.take('splinter');
  for(const cmd of ['run se','run se','run e','s','se','run ne','u','take binoculars','d','take binoculars','u','out','d']){
    await game.processInput(cmd);
  }
  assert.equal(game.state.room,'south_reservoir');
  assert.equal(game.state.itemAt('spade'),'underwater');
  assert.ok(game.state.carrying('binoculars'));
  return game;
}
