import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {giantFilmView} from '../promontory-film.js';

async function atDish(){
  const engine=createPrologueSession();
  await engine.activateChapter('wabe');
  engine.state.chapter='wabe';
  engine.moveTo('north_bog');
  await engine.processInput('n');
  assert.equal(engine.state.room,'promontory');
  return engine;
}

test('涉入、提前离碟与存档恢复均保留男孩吹泡的回合顺序',async()=>{
  const engine=await atDish();
  await engine.processInput('涉入碟子');
  assert.equal(giantFilmView(engine.state).inDish,true);
  const restored=createPrologueSession();
  await restored.deserialize(engine.serialize());
  await restored.processInput('爬出碟子');
  assert.equal(giantFilmView(restored.state).inDish,false);
  await restored.processInput('s');
  assert.equal(restored.state.room,'north_bog');
  assert.equal(giantFilmView(restored.state).wrapped,false);

  await engine.processInput('s');
  assert.equal(engine.state.room,'promontory');
  await engine.processInput('wait');
  assert.deepEqual(giantFilmView(engine.state),{inDish:false,wrapped:true,age:0});
  assert.equal(engine.state.has('soap_bubble'),false);
  await engine.processInput('s');
  await engine.processInput('sw');
  assert.equal(engine.state.room,'waterfall');
  assert.equal(giantFilmView(engine.state).age,2);
  await restored.deserialize(engine.serialize());
  await restored.processInput('wait');
  assert.equal(giantFilmView(restored.state).age,3);
  await restored.processInput('wait');
  assert.equal(giantFilmView(restored.state).wrapped,false);
});
