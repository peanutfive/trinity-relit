import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {desertClockView} from '../desert-clock.js';

const ridge='southern_foothills',bank='south_reservoir',entry={x:73,y:195,face:'right'};
const gear=['binoculars','splinter','paper_bird'];
async function act(g,command,cost=1,room=ridge){
  const s=g.state,turn=s.turns,seconds=desertClockView(s).seconds,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  const before={...s.serialize(),visual:{player:entry,hotspots:getHotspots(s)}};
  await g.processInput(command);
  assert.equal(s.room,room,command);assert.equal(s.turns,turn+cost,command);
  assert.equal(desertClockView(s).seconds,seconds+cost*15,command);
  if(before.room===s.room)rememberIndoorDrops(before,s,SCENES[s.room]);
  return lines.join(' ');
}
async function arrive(){
  const g=await retrieveGlasses();
  // Exercise a carried-paper save as well as the usual post-flight inventory.
  await act(g,'u',1,'edge_reservoir');await act(g,'in',1,'reservoir');
  await act(g,'d',1,'underwater');await act(g,'take splinter',1,'underwater');
  await act(g,'u',1,'reservoir');await act(g,'out',1,'edge_reservoir');await act(g,'d',1,bank);
  g.state.take('paper_bird');
  await act(g,'run e',10);
  return g;
}
function check(s,id){
  const scene=SCENES[s.room],objects=getHotspots(s);
  const o=objects.find(o=>o.itemId===id);
  assert.ok(o,id);
  assert.ok(!isBlocked(scene,o.x,o.y));
  assert.deepEqual(o.drawAt,[o.x,o.y]);
  assert.equal(nearbyTarget(objects,{x:o.x,y:o.y,face:'down'}),o);
  for(const padding of [0,8])assert.equal(pointerTarget(objects,o.pointerShape,{padding}),o,id);
  return o.drawAt;
}

test('山麓行囊逐件放在脚边，旧式无落点存档也避开走鹃，逐件取回不移动别件',async()=>{
  let g=await arrive();
  const slots=new Map();
  for(const id of gear){
    await act(g,'drop '+id.replace('_',' '));
    const pos=check(g.state,id);
    assert.ok(Math.hypot(pos[0]-entry.x,pos[1]-entry.y)<43);
    slots.set(id,pos);
    for(const [other,spot] of slots)assert.deepEqual(check(g.state,other),spot);
  }
  const old=g.serialize();
  for(const key of Object.keys(old.state.counters))if(key.startsWith('ranch_floor_')||key.startsWith('runner_foot_'))delete old.state.counters[key];
  const legacy=await restore(old);
  for(const id of gear)check(legacy.state,id);
  g=await restore(g.serialize());
  for(const [id,spot] of slots){
    assert.deepEqual(check(g.state,id),spot);
    await act(g,'take '+id.replace('_',' '));
    assert.ok(g.state.carrying(id));
  }
});
test('查看地面按后放先取排列，整批拾取只过一拍，不重复奖励望远镜',async()=>{
  const g=await arrive(),s=g.state,score=s.score;
  await act(g,'drop binoculars');await act(g,'drop splinter');
  const observed=new Set(),gravel=()=>pointerTarget(getHotspots(s,{observed}),{x:153,y:223});
  const command=()=>keyboardInteraction(s,gravel(),{observed}).command;
  assert.equal(command(),'look down');
  assert.match(await act(g,command()),/splinter \(providing light\), a pair of binoculars and a roadrunner/);
  observed.add(gravel().id);
  assert.equal(command(),'take all');
  assert.match(await act(g,command()),/The splinter: Taken. The pair of binoculars: Taken/);
  assert.equal(s.score,score);assert.equal(command(),'look down');
  await act(g,'run nw',20,bank);
  assert.ok(gear.every(id=>s.carrying(id)));
});
test('望远镜挂带跨山麓章界仍可使用，佩戴照常举镜，放下自动摘镜',async()=>{
  const g=await arrive();
  assert.match(await act(g,'wear binoculars'),/put on/);
  assert.match(await act(g,'look at mountains through binoculars'),/focus/);
  const saved=await restore(g.serialize());
  assert.ok(saved.state.wearing('binoculars'));
  assert.match(await act(saved,'remove binoculars'),/take off/);
  await act(saved,'wear binoculars');
  assert.match(await act(saved,'drop binoculars'),/taking off/);
  assert.ok(saved.state.inRoom('binoculars'));
  await act(saved,'take binoculars');await act(saved,'wear binoculars');
  await act(saved,'run n',20,bank);
  assert.ok(saved.state.wearing('binoculars'));
});
test('木片在沙漠地面也会绘制，仍使用沼泽里那块木片的原图',async()=>{
  const original=globalThis.Image,calls=[];
  try{
    globalThis.Image=class {complete=true;naturalWidth=1536;};
    const {renderWabeSprite}=await import('../wabe-art.js?slope');
    const ctx={save(){},restore(){},drawImage(...args){calls.push(args);}};
    assert.equal(renderWabeSprite(ctx,{kind:'splinter',x:54,y:195},{room:ridge,chapter:'desert'},0),true);
    assert.equal(calls.length,1);
    assert.deepEqual(calls[0].slice(1,5),[35,588,725,411]);
  }finally{
    if(original===undefined)delete globalThis.Image;else globalThis.Image=original;
  }
});
