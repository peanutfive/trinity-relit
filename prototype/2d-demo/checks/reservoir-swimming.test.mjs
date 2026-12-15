import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {bankChoices} from '../reservoir-entry.js';

const pool='reservoir',bottom='underwater',edge='edge_reservoir',bank='south_reservoir';
const compass={n:'north',ne:'northeast',e:'east',se:'southeast',s:'south',sw:'southwest',w:'west',nw:'northwest'};
async function act(g,command,to,breath,cost=1){
  const before=g.state.turns,clock=desertClockView(g.state).seconds;
  const lines=[];g.ui.text=t=>lines.push(t);
  await g.processInput(command);
  const s=g.state;
  assert.equal(s.room,to,command);
  assert.equal(s.turns-before,cost,command);
  assert.equal(desertClockView(s).seconds-clock,cost*15,command);
  assert.equal(s.cnt('reservoir_breath'),breath,command);
  assert.equal(roadrunnerView(s).birdRoom,bank);
  return lines.join(' ');
}
async function afloat(){
  const g=await retrieveGlasses();
  await act(g,'jump in water',pool,0);
  return g;
}

test('水面游向南侧能爬上池沿，其余方向划水和直接走的时间不同',async()=>{
  const g=await afloat();
  for(const [dir,word] of Object.entries(compass)){
    if(dir==='s')continue;
    assert.match(await act(g,dir,pool,0,0),/only way out/);
    assert.match(await act(g,'swim '+word,pool,0),/swim that way/);
  }
  assert.match(await act(g,'swim to shore',pool,0,0),/see any shore/);
  assert.match(await act(g,'swim to edge',pool,0,0),/see any edge/);
  assert.match(await act(g,'swim south',edge,0),/climb out/);
  await act(g,'d',bank,0);
  assert.ok(g.state.carrying('binoculars'));
});
test('每个方向在水底都免费阻挡，主动划水消耗一口气，读档保留剩余呼吸',async()=>{
  const g=await afloat();
  assert.match(await act(g,'swim',bottom,3),/holding your breath/);
  for(const [dir,word] of Object.entries(compass)){
    assert.match(await act(g,dir,bottom,3,0),/hit your head/);
    const branch=await restore(g.serialize());
    assert.match(await act(branch,'swim '+word,bottom,2),/hit your head/);
  }
  assert.match(await act(g,'down',bottom,3,0),/already at the bottom/);
  assert.match(await act(g,'in',bottom,3,0),/already inside/);
  await act(g,'向南游',bottom,2);
  assert.match(await act(g,'swim south',bottom,1),/hold your breath/);
  const returned=await restore(g.serialize());
  await act(returned,'swim up',pool,0);
  await act(returned,'向南游',edge,0);
  await act(returned,'d',bank,0);
  assert.ok(returned.state.carrying('binoculars'));
  assert.match(await act(g,'swim',pool,0),/claw your way/);
});
test('游上来先浮出水面，离开水库要再上一次，直接上行和游泳指令有区别',async()=>{
  const g=await afloat();
  for(const cmd of ['surface','上浮','swim up'])assert.match(await act(g,cmd,pool,0),/not underwater/);
  assert.match(await act(g,'touch water',pool,0),/nothing but water/);
  assert.match(await act(g,'drink water',pool,0),/clean/);
  assert.deepEqual(bankChoices(g.state,'examine water').map(b=>b.command),['touch water','hold breath','dive']);
  const save=g.serialize();
  for(const cmd of ['dive','swim down','dive into water','dive under water','下潜','in']){
    const branch=await restore(save);
    await act(branch,cmd,bottom,3);
    await act(branch,'浮出水面',pool,0);
  }
  await act(g,'d',bottom,3);
  for(const cmd of ['get out of water','climb out','climb out of reservoir','exit reservoir','get out','上岸','up']){
    const branch=await restore(g.serialize());
    assert.match(await act(branch,cmd,pool,0),/gasping/);
    assert.match(await act(branch,cmd,edge,0),/climb out/);
  }
  for(const [cmd,re] of [['swim',/bottom/],['dive',/bottom/],['swim down',/bottom/],['drink water',/Not recommended/],
    ['touch water',/already in/],['dive into water',/already in/],['swim in water',/already in/]])
    assert.match(await act(await restore(g.serialize()),cmd,bottom,2),re);
});
test('无光时撞墙仍可感觉到，划水扣气，摸黑观察不扣气',async()=>{
  const g=await atTower();
  for(const cmd of ['run se','run se','run e','s','se','jump in water'])await g.processInput(cmd);
  await act(g,'dive',bottom,3);
  await act(g,'s',bottom,3,0);
  await act(g,'swim south',bottom,2);
  await act(g,'look down',bottom,2,0);
  await act(g,'swim up',pool,0);
});
