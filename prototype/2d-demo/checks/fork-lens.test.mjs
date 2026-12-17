import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,go,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {SCENES} from '../scene-manifest.js';
import {exitDistance,isBlocked} from '../world.js';
const dirt='southern_dirt_road',fork='tower_far_south_highway';

test('岔口的观察站位均留在可走地面上，点击靠近不会直接触发长途出口',()=>{
  const scene=SCENES[fork];
  for(const object of scene.objects){
    assert.ok(!isBlocked(scene,object.x,object.y),object.id);
    for(const exit of scene.exits)
      assert.ok(exitDistance(exit,object)>Math.max(17,exit.radius),object.id+' '+exit.dir);
  }
});

test('岔口向东和东南均可跑到土路，西和西北跑回只需一拍',async()=>{
  const g=await atTower();
  for(const room of ['south_of_tower','tower_south_highway',fork])await go(g,'run s',room,10);
  const entry=g.serialize();
  for(const dir of ['e','se'])for(const back of ['w','nw']){
    const copy=await restore(entry),s=copy.state;
    const start=desertClockView(s).seconds;
    await go(copy,'run '+dir,dirt,10);
    assert.equal(s.cnt('southern_dirt_road_origin'),1);
    await go(copy,'run '+back,fork,1);
    assert.equal(desertClockView(s).seconds-start,165);
  }
  const foot=await restore(entry);
  await go(foot,'follow dirt road',dirt,20);
  await go(foot,'follow road',fork,1);
  await go(foot,'follow road','tower_crossroads_highway',20);
});

async function approach(){
  const g=await retrieveGlasses();
  await go(g,'run e','southern_foothills',10);
  await go(g,'run s',dirt,20);
  return g;
}

test('从小径到岔口仍望着同一条土路，两条公路、线缆、塔和群山各有焦点',async()=>{
  let g=await approach();
  const observe=async(target,command)=>{
    const obj=getHotspots(g.state,{heldItem:'binoculars'}).find(o=>o.id===g.state.room+':'+target);
    assert.ok(obj,target);
    assert.equal(resolveInteraction(g.state,obj,{heldItem:'binoculars'}),command);
    const lines=[];g.ui.text=t=>lines.push(t);
    await go(g,command,g.state.room,1);
    return lines.join(' ');
  };
  assert.match(await observe('road','look at road through binoculars'),/focus.*dirt road/);
  await go(g,'nw',fork,1);
  g=await restore(g.serialize());
  assert.doesNotMatch(await observe('trail','look at trail through binoculars'),/You focus/);
  for(const [id,noun,pattern] of [['road','road',/northwest road/],['south-road','south road',/south road/],
    ['lines','lines',/instrument lines/],['tower','tower',/searchlight/],['mountains','mountains',/barren/]]){
    const line=await observe(id,'look at '+noun+' through binoculars');
    assert.match(line,/You focus/);assert.match(line,pattern);
  }
  const clock=g.state.turns;
  await g.processInput('look at north road through binoculars');
  assert.equal(g.state.turns,clock);
});

test('赶路截止发生在最后一步时已到达，早一拍截止则仍在岔口，镜筒不会遗失',async()=>{
  const g=await approach();await go(g,'nw',fork,1);
  for(const moves of [115,116]){
    const copy=await restore(g.serialize()),s=copy.state;
    const start=s.cnt('desert_clock_arrival_turn');
    while(!s.dead&&s.turns<start+moves)await copy.processInput('examine road');
    assert.equal(s.dead,false);
    await copy.processInput('run se');
    assert.equal(s.dead,true);assert.equal(s.turns,start+124);
    assert.equal(s.room,moves===115?dirt:fork);
    assert.ok(s.has('binoculars'));
  }
});
