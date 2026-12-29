import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,go} from './desert-road-fixture.mjs';
import {wallTargets} from '../ranch-wall.js';
import {canSelectNearby} from '../wabe-exploration.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {cycleGardenTarget} from '../garden-interaction.js';
import {pointerTarget} from '../interaction-targets.js';

test('十面围墙，观察与翻越可在原地切换，放下望远镜不是翻越的前提',async()=>{
  const g=await retrieveGlasses();
  const visited=new Set();
  const check=()=>{
    const s=g.state;
    assert.ok(canSelectNearby(s));
    const turns=s.turns;
    for(const heldItem of [null,'binoculars']){
      const all=getHotspots(s,{heldItem});
      const walls=all.filter(o=>o.alternate?.id.startsWith('vault:'));
      assert.equal(walls.length,s.room==='back_yard'?2:1,s.room);
      for(const wall of walls){
        const [x,y]=wall.focusPoint;
        assert.equal(pointerTarget(all,{x,y},{padding:6})?.id,wall.id);
        const first=keyboardInteraction(s,wall,{heldItem});
        if(heldItem)assert.equal(first.command,'look at wall through binoculars');
        else assert.match(first.command,/^examine (stone )?wall$/);
        const next=cycleGardenTarget(all,wall,wall.id);
        assert.equal(next.id,wall.alternate.id);
        assert.equal(keyboardInteraction(s,next,{heldItem}).command,'jump over wall');
        assert.deepEqual(next.faceAt,wall.focusPoint);
        assert.equal(cycleGardenTarget(all,wall,next.id,-1).id,wall.id);
      }
    }
    assert.equal(s.turns,turns);
    visited.add(s.room);
  };
  assert.ok(!getHotspots(g.state).some(o=>o.alternate));
  await go(g,'nw','front_yard',1);
  const pair=async()=>{
    const room=g.state.room;
    check();await go(g,'jump over wall',wallTargets[room],1);check();
  };
  await pair();
  await go(g,'n','ne_yard',1);
  await pair();
  await go(g,'jump over wall','ne_yard',1);
  await go(g,'open door','ne_yard',1);
  await go(g,'w','bedroom',1);
  await go(g,'w','spare_room',1);
  await go(g,'open screen door','spare_room',1);
  await go(g,'w','back_yard',1);
  await pair();
  await go(g,'jump over wall','back_yard',1);
  await go(g,'s','hallway',1);
  assert.ok(!getHotspots(g.state).some(o=>o.alternate));
  await go(g,'s','sw_yard',1);
  await pair();
  await go(g,'jump over wall','sw_yard',1);
  await go(g,'e','se_yard',1);
  await pair();
  assert.deepEqual(visited,new Set(Object.keys(wallTargets)));
});
