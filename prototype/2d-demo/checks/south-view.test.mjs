import assert from 'node:assert/strict';
import test from 'node:test';
import {restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {desertClockView} from '../desert-clock.js';

async function south(){
  const g=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w'])await g.processInput(cmd);
  assert.equal(g.state.room,'south_of_tower');
  return g;
}

async function observe(g,target,focus,refocus=true){
  const {room,turns,score}=g.state;
  const command='look at '+target+' through binoculars';
  const obj=getHotspots(g.state,{heldItem:'binoculars'}).find(o=>o.id===room+':'+target.replace(' ','-'));
  assert.equal(resolveInteraction(g.state,obj,{heldItem:'binoculars'}),command);
  const lines=[];
  g.ui.text=t=>lines.push(t);
  await g.processInput(command);
  assert.equal(g.state.room,room);
  assert.equal(g.state.turns,turns+1);
  assert.equal(g.state.score,score);
  assert.equal(g.state.cnt('binoculars_shore_target'),focus);
  assert.equal(lines.some(t=>t.includes('You focus the binoculars')),refocus);
  return lines.join(' ');
}

test('塔南举镜辨认塔灯、山脉与公路，过近的地面不改变焦点',async()=>{
  const g=await south();
  const t=desertClockView(g.state).seconds;
  assert.match(await observe(g,'tower',18),/searchlight/);
  await g.processInput('用望远镜看地面');
  assert.match(await observe(g,'tower',18,false),/searchlight/);
  assert.match(await observe(g,'mountains',10),/barren/);
  assert.match(await observe(g,'road',63),/south road/);
  assert.equal(desertClockView(g.state).seconds,t+75);
  await g.processInput('run s');
  assert.equal(g.state.room,'tower_south_highway');
  assert.match(await observe(await restore(g.serialize()),'road',63,false),/much closer/);
});

test('塔南至岔口的仪器线缆保持同一焦点，放下望远镜可普通查看',async()=>{
  let g=await south();
  for(const room of ['south_of_tower','tower_south_highway','tower_far_south_highway']){
    if(room!=='south_of_tower'){
      await g.processInput('run s');
      g=await restore(g.serialize());
    }
    assert.equal(g.state.room,room);
    const line=getHotspots(g.state).find(o=>o.id===room+':lines');
    assert.equal(resolveInteraction(g.state,line,{}),'examine lines');
    if(room!=='tower_far_south_highway'){
      assert.ok(line.x-12>Math.max(...line.pointerShape.points.map(([x])=>x)));
    }
    assert.match(await observe(g,'lines',64,room==='south_of_tower'),/They appear much closer/);
  }
  assert.match(await observe(g,'road',62),/northwest road/);
  assert.match(await observe(g,'south road',63),/south road/);
});

test('沿路砂砾与看路各有落点，普通查看保留走鹃的地面观察',async()=>{
  const g=await south();
  for(const room of ['south_of_tower','tower_south_highway']){
    if(g.state.room!==room)await g.processInput('run s');
    const mark=heldItem=>getHotspots(g.state,{heldItem}).find(o=>o.kind==='ridge_ground');
    const road=getHotspots(g.state).find(o=>o.id===room+':road');
    const ground=mark();
    assert.ok(Math.hypot(ground.x-road.x,ground.y-road.y)>ground.radius+road.radius);
    assert.equal(mark('binoculars').actions[0].command,'look at ground through binoculars');
    const messages=[];
    g.ui.text=t=>messages.push(t);
    await g.processInput(ground.actions[0].command);
    assert.match(messages.join(' '),/roadrunner on the ground/);
  }
});
