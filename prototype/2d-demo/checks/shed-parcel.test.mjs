import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {shelterView} from '../shed-optics.js';
import {steelKey,keyChoices} from '../shed-key.js';
import {SCENES} from '../scene-manifest.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget,withinReach} from '../interaction-targets.js';
import {placeShedKey} from '../shed-key-motion.js';
import {dialFocus} from '../wabe-exploration.js';

const shed='tower_roadside_shed', beak='roadrunner_beak', heldItem='binoculars';
const eye={heldItem};
const ask='ask roadrunner for key';
const player={x:370,y:157,face:'right'};
const snapshot=s=>({...s.serialize(),visual:{player,hotspots:getHotspots(s,eye)}});
async function visit(id){
  const g=await atTower();
  // Isolate what was in the bill on arrival. The browser route uses
  // the unaltered south bank save and hands over the cloth in person.
  g.state.take('binoculars');
  for(let i=0;i<4;i++)await g.processInput('run s');
  assert.equal(g.state.room,shed);
  g.state.moveItem(id,beak);
  return g;
}
for(const [id,name] of [['bandage','bandage'],['ruby','ruby'],['credit_card','credit card'],['dead_lemming','dead lemming']]){
  test('棚后携物求助，先后捡取和批捡各算各的动作：'+id,async()=>{
    const g=await visit(id),s=g.state,score=s.score,t=s.turns;
    await g.processInput(ask);
    assert.equal(s.itemAt(id),beak);
    assert.equal(s.turns,t);assert.ok(!s.itemAt(steelKey));
    await g.processInput(shelterView);
    assert.ok(keyChoices(s,shelterView).some(o=>o.command===ask));
    const snap=snapshot(s);
    await g.processInput(ask);
    assert.equal(s.turns,t+1);
    assert.equal(s.score,score+6);
    assert.ok(s.inRoom(id)&&s.inRoom(steelKey));
    placeShedKey(snap,s,SCENES[shed]);
    const pair=g.serialize(),points=getHotspots(s,eye);
    for(const item of [id,steelKey]){
      const o=points.find(p=>p.itemId===item);
      assert.ok(withinReach(player,o));
      assert.equal(pointerTarget(points,o,{padding:10}).itemId,item);
      assert.ok(dialFocus(o).focusPoint[1]<o.y-6);
      assert.equal(resolveInteraction(s,o,eye),'take '+(item===id?name:'steel key'));
      assert.equal(resolveInteraction(s,o.alternate,eye),'take all');
    }
    for(const first of [id,steelKey]){
      const e=await restore(pair),other=first===id?steelKey:id;
      const act=item=>e.processInput('take '+(item===id?name:'steel key'));
      await act(first);
      assert.ok(e.state.carrying(first)&&e.state.inRoom(other));
      const remaining=getHotspots(e.state,eye).find(p=>p.itemId===other);
      assert.ok(!remaining.alternate);
      assert.deepEqual(remaining.drawAt,points.find(p=>p.itemId===other).drawAt);
      await act(other);
      assert.equal(e.state.turns,t+3);assert.equal(e.state.score,score+7);
    }
    await g.processInput('take all');
    assert.equal(s.turns,t+2);
    assert.ok(s.carrying(steelKey)&&s.carrying(id));
    await g.processInput(ask);
    assert.equal(s.score,score+7);
    assert.ok(s.carrying(steelKey)&&s.carrying(id));
  });
}

test('满载时先拿回旅鼠可能拿不动钥匙，单取较轻的钥匙仍可得分',async()=>{
  const g=await visit('dead_lemming'),s=g.state;
  // Reproduce the original load of 22 before picking up the lemming.
  for(const item of ['cage','splinter'])s.take(item);
  s.wear('shroud');
  await g.processInput(shelterView);
  await g.processInput(ask);
  const checkpoint=g.serialize(),score=s.score;
  const lines=[];
  g.ui.text=g.ui.system=t=>lines.push(t);
  await g.processInput('take all');
  assert.ok(s.carrying('dead_lemming'));assert.ok(s.inRoom(steelKey));
  assert.equal(s.score,score);assert.match(lines.join(''),/too heavy/);
  const retry=await restore(checkpoint);
  await retry.processInput('take steel key');
  assert.ok(retry.state.carrying(steelKey)&&retry.state.inRoom('dead_lemming'));
  assert.equal(retry.state.score,score+1);
});
