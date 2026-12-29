import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower} from './desert-road-fixture.mjs';
import {TOWER_RUBY_BOX as lid} from '../roadrunner-story.js';
import {caseChoices} from '../tower-case.js';
import {pickupTooHeavy} from '../item-mass.js';

const tool='screwdriver',put='put screwdriver on box',take='take screwdriver from box';
async function setup(){
  const game=await atTower();
  const lines=[];
  game.ui.text=game.ui.system=t=>lines.push(t);
  game.state.take(tool);game.state.setFlag('assembly_screwdriver_scored');
  const act=async(input,cost=1)=>{
    const turns=game.state.turns;
    lines.length=0;
    await game.processInput(input);
    assert.equal(game.state.turns-turns,cost,input);
    return lines.join('');
  };
  return {game,act};
}

test('放盖与拿回各耗一拍，箱子和地面不会同时列出工具，拿回宝石后按放置顺序列两件',async()=>{
  const {game:g,act}=await setup();
  const original=g.state.score;
  assert.equal(caseChoices(g.state,'examine box',tool).find(a=>a.id==='case-place-tool').command,put);
  await act(put);
  assert.equal(g.state.itemAt(tool),lid);
  assert.equal(g.state.itemAt('ruby'),lid);
  const both=g.serialize();
  assert.match(await act('examine box'),/螺丝刀.*红宝石/s);
  assert.doesNotMatch(await act('look down'),/螺丝刀/);
  assert.match(await act('examine screwdriver'),/普通/);
  await act('take ruby');
  assert.equal(g.state.itemAt(tool),lid);
  assert.doesNotMatch(await act('examine box'),/红宝石/);
  await act('put ruby on box');
  await g.deserialize(g.serialize());
  assert.match(await act('examine box'),/红宝石.*螺丝刀/s);
  await act(take);
  assert.ok(g.state.carrying(tool));
  assert.equal(g.state.itemAt('ruby'),lid);
  assert.equal(g.state.score,original+1);
  await g.deserialize(both);
  assert.match(await act('examine box'),/螺丝刀.*红宝石/s);
  await act('take screwdriver');
  assert.ok(g.state.carrying(tool));
  assert.equal(g.state.score,original);
});

test('口袋里的工具不能直接上盖，工具放在盖上时不能隔空试锁或放地',async()=>{
  const {game:g,act}=await setup();
  await act('put screwdriver in pocket');
  assert.match(await act(put),/口袋/);
  assert.ok(g.state.inPocket(tool));
  await act('take screwdriver from pocket');
  await act(put);
  for(const cmd of [put,'drop screwdriver','put screwdriver in pocket','put screwdriver in padlock']){
    assert.match(await act(cmd,0),/手里没有/);
    assert.equal(g.state.itemAt(tool),lid);
  }
  await act(take);
  assert.match(await act(take),/已经在你手里/);
  await act('drop screwdriver');
  assert.match(await act(take),/不在箱盖/);
  assert.ok(g.state.inRoom(tool));
});

test('超重取不动时地面不生成副本，保持原来盖上的两件物品和分数',async()=>{
  const {game:g,act}=await setup();
  const s=g.state,score=s.score;
  await act(put);
  for(const id of ['lump','axe','umbrella'])s.take(id);
  assert.ok(pickupTooHeavy(s,tool));
  assert.match(await act(take),/负重太大/);
  assert.match(await act('take ruby'),/负重太大/);
  assert.equal(s.itemAt(tool),lid);
  assert.equal(s.itemAt('ruby'),lid);
  assert.ok(!s.inRoom(tool)&&!s.inRoom('ruby'));
  assert.equal(s.score,score);
});
