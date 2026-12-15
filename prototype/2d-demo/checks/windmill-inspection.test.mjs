import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {desertClockView} from '../desert-clock.js';

const foot='under_windmill',deck='windmill',pool='reservoir';
async function approach(){
  const game=await atTower();
  game.state.take('splinter');
  for(const cmd of ['run se','run se','run e','run e','run se'])await game.processInput(cmd);
  assert.equal(game.state.room,foot);
  return game;
}
async function act(g,cmd,room,turns=1){
  const before=g.state.turns,time=desertClockView(g.state).seconds;
  const lines=[];g.ui.text=line=>lines.push(line);
  await g.processInput(cmd);
  assert.equal(g.state.room,room,cmd);
  assert.equal(g.state.turns-before,turns,cmd);
  assert.equal(desertClockView(g.state).seconds-time,turns*15,cmd);
  return lines.join(' ');
}
function tap(g,x,y,options={}){
  const target=pointerTarget(getHotspots(g.state,options),{x,y});
  return keyboardInteraction(g.state,target,options).command;
}

test('翻折前从梯下抬头、看横梁与靠近梯子，普通攀登不会误作观察',async()=>{
  const g=await approach();
  assert.match(await act(g,'examine platform',foot,0),/any platform/);
  assert.match(await act(g,'抬头看',foot),/ladder leads up/);
  assert.match(await act(g,'查看横梁',foot),/square landing/);
  assert.match(await act(g,'take landing',foot),/impossible/);
  assert.match(await act(g,tap(g,82,145),foot),/tiptoe/);
  assert.match(await act(g,tap(g,282,39),foot),/square landing/);
  assert.equal(tap(g,271,119),'u');
  await act(g,'爬上木梯',deck);
  assert.equal(g.state.cnt('windmill_strain'),1);
});

test('破损梯子仍能观察和尝试攀爬，直接上行不扣时，镜中能分辨梯子与木台',async()=>{
  const g=await retrieveGlasses();
  await act(g,'run ne',foot,10);
  assert.match(await act(g,'u',foot,0),/broken/);
  assert.match(await act(g,tap(g,271,119),foot),/ladder leads up/);
  assert.match(await act(g,tap(g,271,119,{observed:new Set(['under_windmill:ladder'])}),foot),/broken/);
  const lens={heldItem:'binoculars'};
  assert.match(await act(g,tap(g,271,119,lens),foot),/focus the binoculars on the ladder/);
  const restored=await restore(g.serialize());
  assert.doesNotMatch(await act(restored,'用望远镜看梯级',foot),/You focus/);
  assert.match(await act(restored,'用望远镜看木台',foot),/focus the binoculars on the windmill/);
  assert.doesNotMatch(await act(restored,tap(restored,282,39,lens),foot),/You focus/);
  assert.match(await act(restored,tap(restored,82,145,lens),foot),/focus the binoculars on the reservoir/);
});

test('木台检查消耗承重，回梯后存读不会重置，再次登梯翻折后可潜水取镜',async()=>{
  const g=await approach();
  await act(g,'u',deck);
  assert.match(await act(g,'examine floor',deck,0),/any floor/);
  await act(g,'inventory',deck,0);
  assert.equal(g.state.cnt('windmill_strain'),1);
  assert.match(await act(g,tap(g,240,151),deck),/gray and rotten.*wooden moan/s);
  assert.match(await act(g,tap(g,53,111),deck),/down below.*sagging/s);
  await act(g,'climb down ladder',foot);
  const saved=await restore(g.serialize());
  assert.equal(saved.state.cnt('windmill_strain'),3);
  assert.match(await act(saved,'climb ladder',pool),/ascend.*CRACK!/s);
  assert.equal(saved.state.itemAt('binoculars'),'underwater');
  const score=saved.state.score;
  for(const [cmd,to] of [['d','underwater'],['take binoculars','underwater'],['u',pool],['out','edge_reservoir'],['d','south_reservoir']]){
    await act(saved,cmd,to);
  }
  assert.equal(saved.state.score,score+1);
  assert.ok(saved.state.carrying('binoculars'));
});

test('踏板第三次观察先回显再翻折，伸手取镜则立即翻折且不另扣一拍',async()=>{
  const g=await approach();
  await act(g,'u',deck);
  assert.match(await act(g,'查看梯级',deck),/ladder leads down/);
  const branch=await restore(g.serialize());
  assert.match(await act(branch,'take binoculars',pool,0),/CRACK!/);
  assert.match(await act(g,'look in reservoir',deck),/black, murky water/);
  assert.match(await act(g,'查看木台',pool),/gray and rotten.*CRACK!/s);
  assert.equal(g.state.itemAt('binoculars'),'underwater');
});
