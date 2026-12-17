import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {ROADSIDE_SHED as shed,shedChoices} from '../roadside-shed-story.js';
import {shedView} from '../shed-clock.js';
import {desertClockView} from '../desert-clock.js';
import {jeepPassingPage} from '../shed-art.js';
import {getHotspots} from '../interaction-catalog.js';

const fork='tower_far_south_highway',dirt='southern_dirt_road';
const elapsed=s=>s.turns-s.counters.desert_clock_arrival_turn;
async function approach(move){
  const g=await atTower();
  for(let i=0;i<3;i++)await g.processInput('run s');
  assert.equal(g.state.room,fork);
  while(elapsed(g.state)<move-10)await g.processInput('look');
  assert.equal(elapsed(g.state),move-10);
  return g;
}
async function step(g,cmd,cost=1,to=shed){
  const lines=[],s=g.state,start=s.turns,score=s.score,time=desertClockView(s)?.seconds;
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(cmd);
  assert.equal(s.room,to,cmd);assert.equal(s.turns,start+cost,cmd);
  if(time)assert.equal(desertClockView(s).seconds,time+15*cost);
  assert.equal(s.score,score);assert.equal(s.dead,false);
  return lines.join(' ');
}

test('early shelter arrival, clock-driven appearance and single jeep departure survive a save',async()=>{
  const g=await approach(51),line=await step(g,'run s',10);
  assert.match(line,/hiding.*pear-shaped.*jeep roars past.*overcast sky/s);
  assert.ok(jeepPassingPage(line));assert.ok(jeepPassingPage('吉普车轰鸣着驶过'));
  assert.equal(shedView(g.state).pose,1);
  const next=await restore(g.serialize());
  assert.deepEqual(shedView(next.state),shedView(g.state));
  assert.match(await step(next,'wait'),/glancing at his watch/);
  assert.match(await step(next,'倾听'),/idling engines.*his pipe/s);
  assert.match(await step(next,'examine shed'),/nondescript.*disappears/s);
  assert.equal(shedView(next.state).man,false);
  const edge=await approach(65);
  assert.match(await step(edge,'run s',10),/jeep roars past/);
  const after=await approach(66);
  assert.doesNotMatch(await step(after,'run s',10),/jeep roars past/);
});

test('the three visible targets are distinct, with follow-ups and free missing observations',async()=>{
  const g=await approach(75);
  assert.doesNotMatch(await step(g,'run s',10),/pear-shaped|thin man/);
  const points=getHotspots(g.state);
  for(const noun of ['shed','shelter','jeeps']){
    const cmd=points.find(o=>o.id===shed+':'+noun).actions[0].command;
    assert.equal(cmd,'examine '+noun);
    assert.ok(shedChoices(g.state,cmd).length>=2);
  }
  for(const cmd of ['open door','查看墙','听无线电','listen to engines','examine guards','listen to voices'])
    assert.match(await step(g,cmd,0),/can't|vocabulary/);
  for(const [cmd,phrase] of [['look behind the shed',/heavy timber/],['examine bunker',/open south entrance/],
    ['look inside shelter',/men and equipment/],['听掩体',/crackling radios/],['x the jeep',/near the shelter/],
    ['查看士兵',/steering wheels/],['listen to jeeps',/idling engines.*steps into view/s]])
    assert.match(await step(g,cmd),phrase);
  assert.equal(shedView(g.state).man,true);
  const loaded=await restore(g.serialize()),lines=[];
  loaded.ui.text=text=>lines.push(text);
  loaded.describeRoom();
  assert.match(lines.join(''),/standing just inside/);
  const old=g.serialize();delete old.state.counters.desert_clock_arrival_turn;
  const legacy=await restore(old);
  assert.doesNotMatch(await step(legacy,'look'),/thin man|pear-shaped/);
  assert.equal(desertClockView(legacy.state),null);
});

test('east rounds the corner in one move, southeast costs a journey; timed events occur where heard',async()=>{
  const g=await approach(75);
  await step(g,'run s',10);
  const save=g.serialize();
  for(const [cmd,cost] of [['e',1],['run e',1],['se',20],['run se',10]]){
    const route=await restore(save),line=await step(route,cmd,cost,dirt);
    if(cost===1)assert.match(line,/slip quietly/);
    else assert.match(line,/steps into view.*overcast sky.*his watch/s);
    assert.doesNotMatch(await step(route,'look',1,dirt),/thin man/);
  }
  const trip=await restore(save);
  await step(trip,'run se',10,dirt);
  assert.match(await step(trip,'run nw',20),/Minus five minutes.*flare/s);
  assert.match(await step(trip,'run n',10,fork),/reappears inside/);
  const late=await approach(100);
  await step(late,'run s',10);
  const walk=await step(late,'n',20,fork);
  assert.match(walk,/Minus five minutes.*rocket flare.*reappears inside.*Minus two minutes.*out of their jeeps.*Another flare/s);
  assert.equal(walk.match(/loudspeaker/g).length,2);
});

test('the drivers leave at the second announcement, including when it falls on arrival',async()=>{
  const g=await approach(116);
  assert.match(await step(g,'run s',10),/glancing at his watch/);
  const before=g.serialize();
  assert.match(await step(g,'wait'),/pipe.*Minus two minutes.*hurry out/s);
  assert.equal(shedView(g.state).drivers,false);
  const later=await restore(g.serialize());
  const description=[];
  later.ui.text=text=>description.push(text);later.describeRoom();
  assert.doesNotMatch(description.join(''),/manned by/);
  assert.match(await step(later,'examine soldiers'),/in the trenches.*disappears/s);
  assert.doesNotMatch(await step(later,'look'),/manned by|thin man/);
  const again=await restore(before);
  assert.match(await step(again,'examine soldiers'),/steering wheels.*hurry out/s);
  const arriving=await approach(117);
  assert.match(await step(arriving,'run s',10),/manned by.*hurry out/s);
  assert.equal(shedView(arriving.state).drivers,false);
});
