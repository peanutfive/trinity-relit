import assert from 'node:assert/strict';
import {lockPortalShadow} from './vertex-install-fixture.mjs';
import {sandpileItems} from '../japan-air-story.js';

async function play(engine,commands){
  for(const command of commands){
    await engine.processInput(command);
    assert.equal(engine.state.dead,false,command);
  }
}

export async function landInJapan(engine){
  await lockPortalShadow(engine,'sixth');
  const towardMoor=engine.state.flipped?'w':'e';
  await play(engine,['d',towardMoor,towardMoor,'in']);
  assert.equal(engine.state.room,'japan_thin_air');
  await play(engine,['open umbrella']);
  assert.equal(engine.state.room,'playground');
  for(const item of sandpileItems(engine.state)){
    await play(engine,['take '+item]);
    assert.ok(engine.state.has(item),item);
  }
}

export async function returnWithJapanSpade(engine){
  await landInJapan(engine);
  for(let i=0;i<8 && !engine.state.hasFlag('girl_found_playground');i++)
    await play(engine,['wait']);
  await play(engine,['give umbrella to girl','e','take spade','give paper to girl','w','ride bird']);
  assert.equal(engine.state.room,'japan_bird_air');
  await play(engine,['enter white door']);
  assert.equal(engine.state.room,'moor');
  assert.equal(engine.state.itemAt('paper_bird'),'destroyed');
  assert.ok(engine.state.has('spade'));
}
