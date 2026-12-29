import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {shelterView} from '../shed-optics.js';
import {steelKey} from '../shed-key.js';
import {blockedPickup,packingMoves,handStatus} from '../travel-pack.js';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {withinReach} from '../interaction-targets.js';
import {placeShedKey} from '../shed-key-motion.js';
import {SCENES} from '../scene-manifest.js';

const shed='tower_roadside_shed',hand='inventory',bird='roadrunner_beak';
async function deliver(heavy=false){
  const g=await atTower(),s=g.state;
  // Load boundary only. Full browser play carries the paper bird from
  // an older park save, rather than the original's credit card.
  for(const id of ['binoculars','bandage','splinter','ruby','paperback','slip'])s.take(id);
  if(heavy)s.take('shroud');
  else{s.take('credit_card');s.wear('shroud');}
  s.setFlag('paperback_open');s.setFlag('paperback_bookmark_scored');
  for(let i=0;i<4;i++)await g.processInput('run s');
  assert.equal(s.room,shed);
  await g.processInput(shelterView);
  const before={...s.serialize(),visual:{player:{x:368,y:156},hotspots:getHotspots(s)}};
  await g.processInput('ask roadrunner for key');
  placeShedKey(before,s,SCENES[shed]);
  assert.equal(s.carryCount(),8);assert.equal(s.itemAt(steelKey),shed);
  return g;
}
async function act(g,input,place,points=0){
  const s=g.state,score=s.score,time=desertClockView(s).seconds,turn=s.turns,lines=[];
  g.ui.text=g.ui.system=t=>lines.push(t);
  await g.processInput(input);
  assert.equal(s.itemAt(steelKey),place,input);
  assert.equal(s.score-score,points,input);assert.equal(s.turns-turn,1,input);
  assert.equal(desertClockView(s).seconds-time,15,input);
  return lines.join(' ');
}
test('棚后满手首次拿取保留地面和分数，读回后四种腾手办法均可独立重试',async()=>{
  const g=await deliver(),s=g.state;
  assert.match(await act(g,'take steel key',shed),/holding too much/);
  assert.ok(blockedPickup(s,'take steel key'));assert.ok(!blockedPickup(s,'examine steel key'));
  const moves=packingMoves(s,g.currentRoom());
  assert.deepEqual(moves.map(m=>m.id),['strap','insert','slip','book']);
  assert.match(handStatus(s),/已满/);
  for(const move of moves){
    const r=await restore(g.serialize()),t=r.state;
    const key=getHotspots(t).find(o=>o.itemId===steelKey);
    assert.ok(withinReach({x:368,y:156},key));
    await act(r,move.command,shed);
    assert.equal(t.carryCount(),7);assert.ok(!blockedPickup(t,'take steel key'));
    assert.doesNotMatch(handStatus(t),/已满/);
    await act(r,'take steel key',hand,1);
    await act(r,'drop steel key',shed);
    await act(r,'take steel key',hand);
    assert.equal(t.carryCount(),8);
  }
});
test('同时超重和满手时先报重量，夹回不减重量，挂上望远镜再试可拿',async()=>{
  const g=await deliver(true);
  assert.match(await act(g,'take steel key',shed),/load is too heavy/);
  await act(g,'put slip in book',shed);
  assert.equal(g.state.carryCount(),7);assert.ok(blockedPickup(g.state,'take steel key'));
  assert.match(await act(g,'take steel key',shed),/load is too heavy/);
  await act(g,'wear binoculars',shed);
  assert.ok(!blockedPickup(g.state,'take steel key'));
  await act(g,'take steel key',hand,1);
});
test('满手摸袋和递给走鹃不能绕过第九件限制，收好书签才能交接',async()=>{
  const g=await deliver();
  await act(g,'drop bookmark',shed);
  await act(g,'take steel key',hand,1);
  await act(g,'put steel key in pocket','pocket');
  await act(g,'take bookmark','pocket');
  const h=await restore(g.serialize());
  assert.equal(h.state.carryCount(),8);
  for(const cmd of ['take steel key','take steel key from pocket','从口袋取出钥匙']){
    assert.match(await act(h,cmd,'pocket'),/holding too much/);
    assert.equal(h.state.carryCount(),8);
  }
  assert.match(await act(h,'give steel key to roadrunner','pocket'),/out of your pocket first/);
  assert.ok(!h.state.inRoom(steelKey));
  await act(h,'put slip in pocket','pocket');
  await act(h,'give steel key to roadrunner',bird);
  await act(h,'take steel key from roadrunner',hand);
  assert.match(await act(h,'examine steel key',hand),/anything unusual/);
});
