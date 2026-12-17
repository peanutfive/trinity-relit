import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {keyboardInteraction} from '../interaction-context.js';
import {pointerTarget} from '../interaction-targets.js';
import {getHotspots} from '../interaction-catalog.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {drawWaterCast,waterCast} from '../reservoir-cast.js';

const rim='edge_reservoir',pool='reservoir',bottom='underwater';
async function arrive(){
  const g=await atTower(),s=g.state;
  for(const id of ['bandage','screwdriver','splinter'])s.take(id);
  s.toPocket('credit_card');
  for(const cmd of ['run se','run se','run e','run e','run se','sw','u'])await g.processInput(cmd);
  assert.equal(s.room,rim);
  return g;
}
async function act(g,command,room=rim,cost=1){
  const s=g.state,t=s.turns,sec=desertClockView(s).seconds,lines=[];
  g.ui.text=g.ui.system=text=>lines.push(text);
  await g.processInput(command);
  assert.equal(s.room,room,command);assert.equal(s.turns,t+cost,command);
  assert.equal(desertClockView(s).seconds,sec+cost*15,command);
  return lines.join(' ');
}
function snapshot(s){
  return {...s.serialize(),visual:{player:{x:252,y:182,face:'up'},hotspots:getHotspots(s)}};
}

test('池沿普通放下保留脚边落点，手持绷带选池水才会投入，楼梯和下水口不抢目标',async()=>{
  const g=await arrive(),s=g.state,before=snapshot(s);
  assert.match(await act(g,'drop splinter'),/Dropped/);
  rememberIndoorDrops(before,s,SCENES[rim]);
  assert.equal(waterCast(before,s,0),null);
  const objects=getHotspots(s,{heldItem:'bandage'});
  const wood=objects.find(o=>o.itemId==='splinter'),water=pointerTarget(objects,{x:146,y:63});
  assert.equal(s.itemAt('splinter'),rim);
  assert.ok(Math.hypot(wood.x-252,wood.y-182)<25&&!isBlocked(SCENES[rim],wood.x,wood.y));
  assert.equal(pointerTarget(objects,{x:236,y:129}).actions[0].command,'n');
  assert.equal(pointerTarget(objects,{x:234,y:222}).actions[0].command,'d');
  assert.equal(keyboardInteraction(s,water,{heldItem:'bandage'}).command,'put bandage in water');
  assert.match(await act(g,'把绷带放入水中'),/Splash! The bandage sinks/);
  assert.equal(s.itemAt('bandage'),bottom);
  await act(g,'n',pool);assert.match(await act(g,'d',bottom),/completely dark/);
  assert.deepEqual(getHotspots(s).map(o=>o.kind),['passage']);
  await act(g,'take bandage',bottom,0);
  const copy=await restore(g.serialize());
  await act(copy,'u',pool);await act(copy,'s');
  const found=getHotspots(copy.state).find(o=>o.itemId==='splinter');
  assert.deepEqual([found.x,found.y],[wood.x,wood.y]);
  await act(copy,'take splinter');await act(copy,'n',pool);await act(copy,'d',bottom);
  assert.match(await act(copy,'take bandage',bottom),/pick up the bandage/);
  assert.ok(copy.state.carrying('bandage'));
});

test('暗处松手也耗气，投入发光木片后能当场辨认物品，口袋里的卡保持原位',async()=>{
  const g=await arrive(),s=g.state;
  assert.match(await act(g,'put credit card in water'),/pocket first/);
  assert.ok(s.inPocket('credit_card'));
  await act(g,'drop splinter');await act(g,'n',pool);await act(g,'d',bottom);
  assert.match(await act(g,'drop screwdriver',bottom),/sinks to the bottom/);
  assert.match(await act(g,'put bandage in water',bottom),/slowly sinks.*hold your breath/s);
  await act(g,'u',pool);await act(g,'s');
  await act(g,'take splinter');await act(g,'throw splinter into reservoir');
  await act(g,'n',pool);await act(g,'d',bottom);
  assert.ok(getHotspots(s).some(o=>o.itemId==='splinter'));
  await act(g,'take all',bottom);
  for(const id of ['splinter','screwdriver','bandage'])assert.ok(s.carrying(id));
  await act(g,'u',pool);
  assert.match(await act(g,'drop screwdriver',pool),/disappears beneath/);
  assert.equal(s.itemAt('screwdriver'),bottom);
});

test('投入时道具从角色手边落向水面，溅起水花后消失，取回或切场不会重放',async()=>{
  const g=await arrive(),s=g.state,before=snapshot(s);
  await act(g,'put screwdriver in water');
  const cast=waterCast(before,s,3),draws=[],spray=[];
  assert.equal(cast.id,'screwdriver');assert.ok(cast.ty<120&&cast.sy>120);
  const ctx=new Proxy({globalAlpha:1,ellipse:(...a)=>spray.push(a)},{get:(o,k)=>o[k]??(()=>{})});
  const frame=t=>drawWaterCast(ctx,cast,s,3+t,(_,o)=>draws.push(o.kind));
  frame(0);assert.deepEqual(draws,['screwdriver']);assert.equal(spray.length,0);
  frame(cast.duration+.2);assert.ok(spray.length>=9);
  const count=spray.length;
  frame(2);assert.equal(spray.length,count);
  await act(g,'n',pool);frame(0);assert.equal(draws.length,1);
});
