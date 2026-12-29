import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower} from './desert-road-fixture.mjs';
import {caseChoices,lockDetail,resumeCase} from '../tower-case.js';
import {lockTrialPose} from '../roadrunner-art.js';
import {desertClockView} from '../desert-clock.js';
import {pickupTooHeavy} from '../item-mass.js';

const tool='screwdriver',lock='examine padlock',trial='put screwdriver in padlock';
async function setup(){
  const game=await atTower();
  const lines=[];game.ui.text=game.ui.system=t=>lines.push(t);
  const s=game.state;
  s.take(tool);s.setFlag('assembly_paper_lifted');s.setFlag('assembly_screwdriver_scored');
  const act=async input=>{lines.length=0;await game.processInput(input);return lines.join('');};
  return {game,s,act};
}

test('手持工具试锁耗一拍，不开锁、不掉物，口袋和地面有各自的拒绝与耗时',async()=>{
  const {s,act}=await setup();
  const before=s.turns,score=s.score,ruby=s.itemAt('ruby');
  assert.equal(caseChoices(s,lock,tool)[0].command,trial);
  assert.equal(lockDetail(trial),tool);
  assert.match(await act(trial),/螺丝刀塞不进挂锁的锁孔/);
  assert.ok(s.carrying(tool));assert.equal(s.turns,before+1);
  await act('put screwdriver in pocket');
  assert.ok(s.inPocket(tool));
  assert.ok(!caseChoices(s,lock,tool).some(o=>o.id==='case-try-item'));
  assert.match(await act(trial),/口袋/);assert.equal(s.turns,before+3);
  assert.ok(s.inPocket(tool));
  await act('take screwdriver from pocket');await act('drop screwdriver');
  assert.match(await act(trial),/手里没有/);assert.equal(s.turns,before+5);
  assert.ok(s.inRoom(tool));
  await act('take screwdriver');assert.equal(s.turns,before+6);
  assert.equal(s.itemAt('ruby'),ruby);
  assert.equal(s.score,score);
});

test('重装时捡不起地上的工具，减重后可拿回，口袋取出保持原有操作',async()=>{
  const {s,act}=await setup();
  await act('drop screwdriver');
  for(const id of ['lump','axe','umbrella'])s.take(id);
  assert.ok(pickupTooHeavy(s,tool));
  const before=s.turns;
  assert.match(await act('take screwdriver'),/负重太大/);
  assert.ok(s.inRoom(tool));assert.equal(s.turns,before+1);
  s.drop('lump');s.drop('axe');s.drop('umbrella');
  await act('take screwdriver');assert.ok(s.carrying(tool));
  await act('put screwdriver in pocket');s.take('lump');s.take('axe');s.take('umbrella');
  await act('take screwdriver from pocket');assert.ok(s.carrying(tool));
});

test('天光后恢复挂锁画面不重复执行查看，最后一拍的试锁可存读',async()=>{
  const {game,s,act}=await setup();
  const opts=caseChoices(s,lock,tool);
  assert.equal(resumeCase(lock,opts,'cn'),'挂锁');
  assert.equal(resumeCase(lock,[],'cn'),undefined);
  assert.equal(resumeCase('look down',[{id:'tower-ground-listen'}],'both'),'地面 · ground');
  assert.equal(resumeCase('look at box through binoculars',opts,'cn'),undefined);
  s.turns=s.cnt('desert_clock_arrival_turn')+123;
  await act(trial);const save=game.serialize();
  assert.equal(desertClockView(s).seconds,19785);
  await act('examine box');assert.ok(s.dead);
  assert.deepEqual(caseChoices(s,lock,tool),[]);
  await game.deserialize(save);
  assert.ok(!game.state.dead&&game.state.carrying(tool));
  assert.equal(desertClockView(game.state).seconds,19785);
});

test('转动的刀尖对准孔口再退回，关闭特效时静止在右侧',()=>{
  const tip=time=>{
    const p=lockTrialPose(tool,time),reach=p.width*6.6/14;
    return [p.x-reach*Math.cos(p.angle),p.y-reach*Math.sin(p.angle)];
  };
  assert.deepEqual(tip(.5),[182.7,166.1]);
  assert.ok(tip(0)[0]>184&&tip(.9)[0]>184);
  assert.deepEqual(tip(Infinity),tip(1.25));
});
