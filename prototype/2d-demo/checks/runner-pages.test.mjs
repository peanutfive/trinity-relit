import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {carriedByRoadrunner,birdPageHere} from '../roadrunner-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {birdChoices} from '../ranch-bird-offer.js';
import {shelterView} from '../shed-optics.js';
import {steelKey as key} from '../shed-key.js';
import {blockedPickup} from '../travel-pack.js';
import {bookmarkChoices} from '../bookmark-story.js';
import {SCENES} from '../scene-manifest.js';
import {placeShedKey} from '../shed-key-motion.js';
import {rememberBookmarkDrop} from '../shack-route-actions.js';
import {withinReach,pointerTarget} from '../interaction-targets.js';
import {isSegmentWalkable} from '../world.js';

const room='tower_roadside_shed',bill='roadrunner_beak',hand='inventory';
async function step(game,cmd,ticks=1,score=0){
  const s=game.state,t=s.turns,n=s.score,lines=[];
  game.ui.text=game.ui.system=text=>lines.push(text);
  await game.processInput(cmd);
  assert.equal(s.turns-t,ticks,cmd);assert.equal(s.score-n,score,cmd);
  assert.ok(!s.dead);
  assert.ok(Object.values(s.itemLoc).filter(v=>v===bill).length<=1);
  return lines.join(' ');
}
// The full public route starts in the shack. Here vary hand capacity
// and the first book opening independently of the walk to the shed.
async function atShed(full){
  const g=await atTower(),s=g.state;
  s.take('paperback');s.take('binoculars');s.take('splinter');s.take('bandage');
  if(full){
    s.take('ruby');s.take('slip');s.take('credit_card');
    s.setFlag('paperback_open');s.setFlag('paperback_bookmark_scored');
  }
  for(let i=0;i<4;i++)await step(g,'run s',10);
  assert.equal(s.room,room);
  return g;
}
async function deliver(g){
  await step(g,shelterView,1,3);
  await step(g,'ask roadrunner for key',0,3);
  assert.ok(g.state.inRoom(key));
}

for(const [id,item] of [['slip','bookmark'],['paperback','book']]){
  test('棚后递出、直接取回、换下钢钥匙与满手次序 '+id,async()=>{
    const g=await atShed(true),s=g.state;
    await deliver(g);
    const command='give '+item+' to roadrunner';
    const bird=getHotspots(s).find(o=>o.kind==='companion_bird');
    assert.equal(resolveInteraction(s,bird,{heldItem:id}),command);
    await step(g,command);
    assert.ok(birdPageHere(s,id));
    assert.equal(carriedByRoadrunner(s),id);
    const take='take '+item+' from roadrunner';
    assert.ok(birdChoices(s,command).some(o=>o.command===take));
    const after=await restore(g.serialize());
    await step(after,'ask roadrunner for '+item,0);
    assert.ok(after.state.inRoom(id));
    await step(after,'take all');
    assert.ok(after.state.carrying(id));assert.ok(after.state.inRoom(key));
    await step(g,'take all',1,1);
    assert.ok(s.carrying(key));assert.ok(birdPageHere(s,id));
    assert.match(await step(g,take),/holding too much/);
    assert.ok(blockedPickup(s,take));
    await step(g,'give steel key to roadrunner');
    await step(g,'ask roadrunner for key',0);
    const retry=await restore(g.serialize());
    await step(retry,'take all');
    assert.ok(retry.state.carrying(key));assert.ok(retry.state.inRoom(id));
  });
  test('指向走鹃喙中物耗一拍，口头请求不耗时 '+id,async()=>{
    const g=await atShed(true);
    await step(g,'give '+item+' to roadrunner');
    await step(g,'roadrunner, take '+item,0);
    await step(g,'point at '+item);
    assert.ok(g.state.inRoom(id));
    await step(g,'roadrunner, take '+item,0);
    assert.ok(g.state.inRoom(id));
    assert.equal(carriedByRoadrunner(g.state),undefined);
  });
}
test('交接时合书不掉夹页，打开后按实际位置批捡，夹页和钢钥匙只各加一分',async()=>{
  const g=await atShed(false),s=g.state;
  await step(g,'把平装书递给走鹃');
  await step(g,'ask roadrunner for key',0);
  assert.equal(s.itemAt('paperback'),bill);assert.ok(!s.itemAt(key));
  await deliver(g);
  assert.equal(s.itemAt('slip'),'paperback');
  await step(g,'open book');assert.ok(s.inRoom('slip'));
  await step(g,'take all',1,2);
  for(const id of ['slip','paperback',key])assert.equal(s.itemAt(id),hand);
  await step(g,'把书签递给走鹃');
  assert.match(await step(g,'examine bookmark'),/朝上的一面/);
  await step(g,'read poem',0);
  await step(g,'examine diagram',1,3);
  const again=await restore(g.serialize());
  await step(again,'从走鹃嘴里取回书签');
  await step(again,'examine diagram');
});
test('从喙中开书、夹回与取出，单件批捡不凭空拿到走鹃的书',async()=>{
  const g=await atShed(false),s=g.state;
  await step(g,'give book to roadrunner');
  assert.match(await step(g,'read book'),/holding the book/);
  assert.equal(bookmarkChoices(s,'examine book')[0].command,'open book');
  await step(g,'open book');await step(g,'take slip',1,1);
  await step(g,'put slip in book');
  await step(g,'take slip from book');
  assert.ok(s.carrying('slip'));assert.ok(birdPageHere(s,'paperback'));
  const full=await atShed(true);
  await deliver(full);await step(full,'give book to roadrunner');
  await step(full,'put slip in book');
  await step(full,'take all',1,1);
  assert.equal(full.state.itemAt('paperback'),bill);
  assert.ok(full.state.carrying('slip'));
});

test('棚后原地开书时三个物件可单点，也可一起拾起并直接读诗看图',async()=>{
  const game=await atShed(false),s=game.state,scene=SCENES[room];
  await step(game,'give book to roadrunner');
  await step(game,shelterView,1,3);
  const snap=(state,player)=>({...state.serialize(),visual:{player,hotspots:getHotspots(state)}});
  const byId=(s,id)=>getHotspots(s).find(o=>o.itemId===id);
  for(const x of [354,368,380]){
    const g=await restore(game.serialize()),state=g.state;
    const player={x,y:156,face:'right'};
    const before=snap(state,player);
    await step(g,'ask roadrunner for key',0,3);
    placeShedKey(before,state,scene);
    const closed=snap(state,player);
    assert.equal(resolveInteraction(state,byId(state,'paperback')),'take book');
    const open=resolveInteraction(state,byId(state,'paperback').alternate);
    assert.equal(open,'open book');
    assert.equal(resolveInteraction(state,byId(state,key).alternate),'take all');
    await step(g,open);
    rememberBookmarkDrop(closed,state,scene);
    const restored=await restore(g.serialize()),after=restored.state;
    const targets=getHotspots(after);
    for(const id of ['paperback','slip',key]){
      const obj=byId(after,id);
      assert.ok(withinReach(player,obj)&&isSegmentWalkable(scene,player,obj),id);
      assert.equal(pointerTarget(targets,{x:obj.x,y:obj.y-3},{padding:10})?.itemId,id);
      assert.equal(resolveInteraction(after,obj.alternate),'take all');
      assert.deepEqual(obj.drawAt,byId(state,id).drawAt);
    }
    const floor=after.serialize();
    await step(restored,'take all',1,2);
    const choices=bookmarkChoices(after,'take all',floor);
    assert.deepEqual(choices.map(o=>o.command),['read poem','examine diagram']);
    await step(restored,choices[0].command,0);
    await step(restored,choices[1].command,1,3);
    assert.deepEqual(bookmarkChoices(after,'take all',after.serialize()),[]);
  }
});
