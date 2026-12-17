import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,retrieveGlasses,go,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';
import {shelterView,sawCase} from '../shed-optics.js';
import {lensPage,shelterBirdPose} from '../shed-optics-art.js';
import {desertClockView} from '../desert-clock.js';

const room='tower_roadside_shed';
async function arrive(){
  const e=await retrieveGlasses();
  await go(e,'run sw','southern_foothills',10);
  await go(e,'run s','southern_dirt_road',20);
  await go(e,'nw','tower_far_south_highway',1);
  await go(e,'run s',room,10);
  return e;
}
async function act(e,cmd){
  const messages=[];
  e.ui.text=e.ui.system=t=>messages.push(t);
  const t=e.state.turns;
  await e.processInput(cmd);
  assert.equal(e.state.turns,t+1);
  return messages;
}
function look(s,heldItem){
  const marks=getHotspots(s,{heldItem});
  const target=pointerTarget(marks,{x:415,y:119});
  assert.equal(target.id,room+':shelter');
  return resolveInteraction(s,target,{heldItem});
}
test('从风车潜水取镜沿山麓到棚后，肉眼看不清，举镜首见得三分，重看与重新对焦不再记分',async()=>{
  let e=await arrive();
  const score=e.state.score;
  assert.equal(look(e.state,null),'examine shelter');
  assert.match((await act(e,'look inside shelter')).join(' '),/can.t see much detail/);
  assert.equal(e.state.score,score);assert.ok(!e.state.hasFlag(sawCase));
  assert.equal(look(e.state,'binoculars'),shelterView);
  const first=await act(e,shelterView);
  assert.match(first[0],/focus the binoculars on the shelter/);
  assert.match(first[1],/similar to the one you saw under the tower/);
  for(const language of [0,1]){
    assert.deepEqual(first.slice(0,4).map(m=>lensPage(m.split('\n\n')[language])),['room','case','bird',null]);
  }
  assert.equal(e.state.score,score+3);assert.ok(e.state.hasFlag(sawCase));
  assert.ok(!e.state.has('key_padlock'));
  e=await restore(e.serialize());
  const again=(await act(e,'用望远镜看掩体')).join(' ');
  assert.match(again,/lying across the floor.*steel key.*cranes its neck/s);
  assert.doesNotMatch(again,/focus the binoculars|score just went up/);
  await act(e,'look at roadrunner through binoculars');
  assert.match((await act(e,'look at the bunker through the binoculars'))[0],/focus the binoculars/);
  assert.equal(e.state.score,score+3);
});
test('无镜时只给出一般观察，裸眼和远望分开，拿在手里与佩戴均能对焦',async()=>{
  const g=await atTower();
  for(let i=0;i<4;i++)await g.processInput('run s');
  assert.equal(g.state.room,room);
  assert.equal(look(g.state,'binoculars'),'examine shelter');
  const score=g.state.score;
  assert.match((await act(g,shelterView))[0],/can't look through that/);
  assert.equal(g.state.score,score);assert.ok(!g.state.hasFlag(sawCase));
  const e=await arrive();
  await act(e,'wear binoculars');
  assert.ok(e.state.wearing('binoculars'));
  assert.equal(look(e.state,'binoculars'),shelterView);
  assert.match((await act(e,shelterView)).join(' '),/steel key/);
  assert.ok(e.state.wearing('binoculars'));
});
test('最后一分钟初见和重看各耗十五秒，读档后仍保留焦距、持镜和分数',async()=>{
  let e=await arrive();
  while(desertClockView(e.state).seconds<19740)await act(e,'look');
  const score=e.state.score;
  for(const t of [19755,19770,19785]){
    const lines=await act(e,shelterView);
    assert.equal(lines[0].includes('focus the binoculars'),t===19755);
    assert.ok(lines.some(line=>lensPage(line)==='bird'));
    e=await restore(e.serialize());
    assert.equal(e.state.score,score+3);
    assert.equal(desertClockView(e.state).seconds,t);
    assert.ok(e.state.carrying('binoculars'));
  }
  await e.processInput(shelterView);
  assert.ok(e.state.dead);
  assert.equal(shelterBirdPose(0).lean,0);
  assert.ok(shelterBirdPose(.6).lean>shelterBirdPose(Infinity).lean);
});
