import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';

async function arrive(){
  const g=await retrieveGlasses();
  for(const [c,r] of [['nw','front_yard'],['w','front_deck'],['n','ne_yard'],['open door','ne_yard'],['w','bedroom']])
    await go(g,c,r,1);
  return g;
}

async function see(g,cmd,pattern,cost=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  await go(g,cmd,g.state.room,cost);
  const text=lines.join(' ');
  assert.match(text,pattern,cmd);
  return text;
}

test('地板痕迹重述实际外门状态及落地望远镜，门口有别于门槛',async()=>{
  let g=await arrive();
  await see(g,'examine doorway',/outside door is open/);
  await see(g,'look in door',/Little can be seen/);
  await see(g,'examine threshold',/see any threshold/,0);
  await see(g,'look east',/outside door that way/);
  await see(g,'向西看',/unusual in that direction/);
  await see(g,'examine bedroom',/An open outside door/);
  await go(g,'close door','bedroom',1);
  await go(g,'drop binoculars','bedroom',1);
  g=await restore(g.serialize());
  for(const command of ['examine corner','examine area','look in area','search corner']){
    const text=await see(g,command,/rectangular area/);
    assert.match(text,/A closed outside door/);
    assert.equal(text.match(/There's a pair of binoculars here/g)?.length,1);
  }
  await see(g,'search area',/anything unusual/);
  await see(g,'touch area',/with the room/);
  await see(g,'touch corner',/with the corner/);
  await see(g,'look in door',/outside door is closed/);
  for(const noun of ['rectangle','mark','doorframe','mattress'])
    await see(g,'examine '+noun,/vocabulary/,0);
  await go(g,'take binoculars','bedroom',1);
  assert.doesNotMatch(await see(g,'查看浅色区域',/rectangular area/),/binoculars/);
});

test('备用房的三个方向可探看，纱门和卧室外门互不联动，方向追问不扣时间',async()=>{
  const g=await arrive();
  await see(g,'out',/go out/,0);
  await go(g,'close door','bedroom',1);
  await go(g,'in','spare_room',1);
  for(const [dir,reply] of [['north',/bathroom that way/],['w',/screen door that way/],['e',/bedroom that way/],['s',/unusual in that direction/]])
    await see(g,'look '+dir,reply);
  for(const c of ['查看浴室','examine bedroom','look in bathroom','look through doorway'])
    await see(g,c,/Little can be seen/);
  await see(g,'examine doorway',/screen door is closed/);
  for(const c of ['in','out'])await see(g,c,/Which way/,0);
  await see(g,'w',/screen door is closed/,0);
  await go(g,'open screen door','spare_room',1);
  await go(g,'e','bedroom',1);
  await see(g,'e',/outside door is closed/,0);
  await go(g,'w','spare_room',1);
  await see(g,'examine door',/screen door is open/);
});

test('无门浴室向南返回，望远镜在盆内、地板或手中时只在对应位置出现',async()=>{
  let g=await arrive();
  await go(g,'w','spare_room',1);
  await go(g,'enter bathroom','bathroom',1);
  await see(g,'examine bathroom',/doesn't even have a door/);
  for(const c of ['examine door','examine doorway','look through door','examine threshold'])
    await see(g,c,/can't see any/,0);
  for(const dir of ['n','ne','e','se','s','sw','w','nw'])
    await see(g,'look '+dir,/unusual in that direction/);
  await see(g,'n',/no exit/,0);
  await see(g,'listen to sink',/sink is silent/);
  await see(g,'look under sink',/unusual under the sink/);
  await go(g,'put binoculars in sink','bathroom',1);
  assert.doesNotMatch(await see(g,'look down',/roadrunner on the floor/),/binoculars/);
  await see(g,'examine sink',/pair of binoculars/);
  await go(g,'take binoculars from sink','bathroom',1);
  for(const [cmd,room] of [['out','spare_room'],['n','bathroom'],['s','spare_room'],['e','bedroom']]){
    await go(g,cmd,room,1);
    await go(g,'drop binoculars',room,1);
    g=await restore(g.serialize());
    await see(g,'examine ground',/pair of binoculars and a roadrunner on the floor/);
    await see(g,'低头看',/pair of binoculars and a roadrunner on the floor/);
    await go(g,'take binoculars',room,1);
    assert.doesNotMatch(await see(g,'examine floor',/roadrunner on the floor/),/binoculars/);
  }
  await go(g,'e','ne_yard',1);
});
