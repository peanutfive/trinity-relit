import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {pointerTarget} from '../interaction-targets.js';

const north='north_reservoir',south='south_reservoir',mill='under_windmill';
const glasses='binoculars';
async function look(g,cmd,turns=1){
  const lines=[];g.ui.text=text=>lines.push(text);
  await go(g,cmd,g.state.room,turns);
  return lines.join(' ');
}
function hit(g,x,y,heldItem){
  const target=pointerTarget(getHotspots(g.state,{heldItem}),{x,y});
  return keyboardInteraction(g.state,target,{heldItem}).command;
}

test('北岸在木台翻折前可看清方形平台，望远镜和水面动作各有条件',async()=>{
  const game=await atTower();
  for(const cmd of ['run se','run se','run e','run e'])await game.processInput(cmd);
  assert.equal(game.state.room,north);
  assert.match(await look(game,hit(game,452,113)),/square landing/);
  assert.match(await look(game,hit(game,234,178)),/stand on tiptoe/);
  assert.match(await look(game,'look in reservoir'),/filled to the brim/);
  assert.match(await look(game,'examine reservoir'),/sixty feet long/);
  assert.match(await look(game,'听水面'),/reservoir is silent/);
  assert.match(await look(game,'listen to windmill'),/windmill is silent/);
  assert.match(await look(game,'用望远镜看风车',0),/can't see any binoculars/);
  game.state.take('cage');
  assert.equal(hit(game,234,178,'cage'),'put cage in water');
});

test('水面与池壁两岸共用焦距，木台破损、切换和读档后保留真实状态',async()=>{
  const game=await retrieveGlasses();
  assert.equal(game.state.room,south);
  assert.match(await look(game,'look through binoculars at water'),/focus the binoculars on the reservoir/);
  await go(game,'run ne',mill,10);
  await go(game,'run nw',north,10);
  const loaded=await restore(game.serialize());
  const water=hit(loaded,234,178,glasses);
  assert.equal(water,'look at reservoir through binoculars');
  assert.doesNotMatch(await look(loaded,water),/You focus/);
  assert.match(await look(loaded,'观察风车'),/broken-down landing/);
  assert.match(await look(loaded,'look at water through binoculars'),/^It appears much closer/);
  assert.match(await look(loaded,hit(loaded,452,113,glasses)),/focus the binoculars on the windmill/);
  assert.match(await look(loaded,'透过望远镜观察风车'),/^It appears much closer/);
  assert.match(await look(loaded,'用望远镜看水面'),/focus the binoculars on the reservoir/);
  assert.doesNotMatch(await look(loaded,'look in reservoir'),/spade|splinter|铲|木片/);
  await look(loaded,'drop binoculars');
  assert.match(await look(loaded,'用望远镜看风车'),/have to be holding/);
  assert.equal(loaded.state.cnt('binoculars_shore_target'),1);
});

test('北岸池沿与水面分别观察，持镜合并取景，鸟笼只对水面生效',async()=>{
  const g=await retrieveGlasses();
  await go(g,'run ne',mill,10);await go(g,'run nw',north,10);
  const observed=new Set(),command=(y,heldItem)=>{
    const options={observed,heldItem};
    const objects=getHotspots(g.state,options);
    const target=pointerTarget(objects,{x:302,y});
    return keyboardInteraction(g.state,target,options).command;
  };
  assert.equal(command(138),'examine reservoir');
  observed.add('north_reservoir:rim');
  assert.equal(command(138),'look in reservoir');
  assert.equal(command(178),'examine water');
  assert.equal(command(138,glasses),'look at reservoir through binoculars');
  assert.equal(command(178,glasses),command(138,glasses));
  g.state.take('cage');
  assert.equal(command(138,'cage'),'look in reservoir');
  assert.equal(command(178,'cage'),'put cage in water');
});
