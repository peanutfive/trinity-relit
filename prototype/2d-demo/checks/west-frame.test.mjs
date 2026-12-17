import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {SCENES} from '../scene-manifest.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {findPath,isBlocked} from '../world.js';
import {drawWestFrame} from '../west-frame-art.js';
import {parseWestFrame} from '../west-frame.js';
import {desertClockView} from '../desert-clock.js';

const west='west_of_tower',scene=SCENES[west];
const stops=[
  ['climb framework',118,124,/climb onto the framework/],
  ['examine framework',150,76,/fifty feet high/],
  ['look under barrel',137,130,/under the barrel/],
  ['examine barrel',143,107,/any openings/],
  ['listen to framework',160,118,/framework is silent/],
];
async function station(){
  const g=await atTower();
  await go(g,'w',west,20);
  return g;
}
async function read(g,cmd,pattern){
  const lines=[],s=g.state,before=s.serialize(),clock=desertClockView(s).seconds;
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(cmd);
  assert.match(lines.join(' '),pattern,cmd);
  assert.equal(s.turns,before.turns+1,cmd);assert.equal(desertClockView(s).seconds,clock+15);
  assert.equal(s.room,west);assert.equal(s.score,before.score);assert.deepEqual(s.itemLoc,before.itemLoc);
  assert.ok(!s.dead);
}

test('塔西的两根钢柱、横梁、悬筒和筒底分开命中，存读后仍能向东回塔',async()=>{
  let g=await station(),at={x:52,y:183};
  for(const [cmd,x,y,pattern] of stops){
    const objects=getHotspots(g.state),hit=pointerTarget(objects,{x,y},{padding:6});
    assert.equal(resolveInteraction(g.state,hit),cmd);
    assert.ok(!isBlocked(scene,hit.x,hit.y));assert.ok(findPath(scene,at,hit).length);
    assert.equal(nearbyTarget(objects,{x:hit.x,y:hit.y,face:'up'}),hit);
    await read(g,cmd,pattern);at=hit;
    if(cmd==='examine framework')g=await restore(g.serialize());
  }
  await go(g,'run e','base_of_tower',10);
  assert.equal(parseWestFrame(g.state,'look under barrel'),null);
});
test('钢架与悬筒的中英文动作使用塔西本地回应',async()=>{
  const save=(await station()).serialize();
  for(const [pattern,commands] of [
    [/fifty feet high/,['examine steel','look inside framework','查看钢梁']],
    [/way into this oversized barrel/,['look in barrel','往悬筒里看']],
    [/under the framework/,['look under framework','看钢架下面']],
    [/under the barrel/,['查看悬筒下方']],
    [/nothing behind the barrel/,['look behind barrel','看悬筒后面']],
    [/nothing behind the framework/,['look behind framework','看钢架后面']],
    [/Fiddling with the barrel/,['touch barrel','摸悬筒']],
    [/Fiddling with the framework/,['touch framework','触碰钢架']],
    [/climb onto the barrel/,['climb barrel','爬悬筒']],
    [/barrel is silent/,['listen to barrel','听悬筒']],
    [/framework is silent/,['倾听钢架']],
    [/hear anything unusual/,['listen','听听四周']],
    [/see anything unusual/,['look up','抬头看']],
    [/roadrunner on the ground/,['look down','低头看']],
  ])for(const cmd of commands)await read(await restore(save),cmd,pattern);
});
test('塔西近景使用同一原画，五处视野互异，关动效时直接看清目标',()=>{
  const crops=new Set(),plate={naturalWidth:1280,naturalHeight:768};
  const resolve=()=>plate;
  for(const [cmd] of stops){
    let frame;
    const c={save(){},restore(){},createRadialGradient(){return {addColorStop(){}};},fillRect(){},
      drawImage(source,x,y,w,h){assert.equal(source,plate);assert.ok(x>=0&&y>=0&&x+w<=1280&&y+h<=768);
        assert.ok(Math.abs(w/h-5/3)<1e-6);frame=[x,y,w,h];}};
    for(const t of [0,.3,.85,2])assert.ok(drawWestFrame(c,resolve,cmd,t));
    const final=frame;drawWestFrame(c,resolve,cmd,null);assert.deepEqual(frame,final);
    crops.add(frame.join(','));
  }
  assert.equal(crops.size,5);
  assert.equal(drawWestFrame(null,resolve,'run e',0),false);
  assert.equal(drawWestFrame(null,()=>null,'examine barrel',0),false);
});
