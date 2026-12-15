import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {canLowerGlasses} from '../ranch-carry-story.js';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater';
async function act(g,cmd,to=g.state.room,cost=1){
  const start=g.state.turns,clock=desertClockView(g.state).seconds,score=g.state.score;
  const lines=[];g.ui.text=t=>lines.push(t);
  await g.processInput(cmd);
  assert.equal(g.state.room,to,cmd);
  assert.equal(g.state.turns-start,cost,cmd);
  assert.equal(desertClockView(g.state).seconds-clock,cost*15);
  assert.equal(g.state.score,score);
  return lines.join(' ');
}
async function arrive(room){
  const g=await retrieveGlasses();
  if(room===rim)await act(g,'u',rim);
  if(room===pool||room===bottom)await act(g,'jump in water',pool);
  if(room===bottom)await act(g,'d',bottom);
  return g;
}
for(const room of [bank,rim,pool,bottom])for(const worn of [false,true]){
  test(room+(worn?' 挂镜':' 持镜')+'，原处放下和明确放入水中分别处理，读档后仍能取回',async()=>{
    const origin=await arrive(room===bottom?pool:room);
    if(worn)await act(origin,'wear binoculars');
    if(room===bottom)await act(origin,'d',bottom);
    assert.ok(canLowerGlasses(origin.state));
    const before=origin.state.itemAt('binoculars');
    assert.match(await act(origin,'throw binoculars',room,0),/What do you want to throw/);
    assert.equal(origin.state.itemAt('binoculars'),before);
    for(const cmd of ['drop binoculars','put binoculars in water','throw binoculars into reservoir']){
      let g=await restore(origin.serialize());
      const reply=await act(g,cmd);
      assert.equal(reply.includes('taking off'),worn);
      const dry=cmd==='drop binoculars'&&(room===bank||room===rim);
      const location=dry?room:bottom;
      assert.equal(g.state.itemAt('binoculars'),location);
      assert.ok(!canLowerGlasses(g.state));
      g=await restore(g.serialize());
      if(!dry){
        if(room===bank)await act(g,'jump in water',pool);
        if(room===rim)await act(g,'n',pool);
        if(room!==bottom)await act(g,'d',bottom);
      }
      await act(g,'take binoculars');
      assert.equal(g.state.itemAt('binoculars'),'inventory');
    }
  });
}
test('主动屏息后上岸并不换气，原路下水仍警告，水下浮出才换气',async()=>{
  const g=await arrive(pool);
  await act(g,'hold breath');
  await act(g,'swim south',rim);
  assert.equal(g.state.cnt('reservoir_breath'),2);
  const saved=g.serialize();
  assert.match(await act(g,'hold breath'),/already holding[^]*much longer/);
  const h=await restore(saved);
  assert.match(await act(h,'n',pool),/much longer/);
  assert.equal(h.state.cnt('reservoir_breath'),1);
  const fresh=await arrive(bottom);
  await act(fresh,'u',pool);
  assert.equal(fresh.state.cnt('reservoir_breath'),0);
  await act(fresh,'d',bottom);
  assert.equal(fresh.state.cnt('reservoir_breath'),3);
});
