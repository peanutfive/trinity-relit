import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {ferryView} from '../ferry-state.js';
import {parseShackInspection,shackFloorItems} from '../shack-throw.js';
import {returnWithJapanSpade} from './japan-route-fixture.mjs';

async function play(g,commands){
  for(const input of commands){
    await g.processInput(input);
    assert.equal(g.state.dead,false,input);
  }
}
async function enterShack(){
  const g=createPrologueSession();
  g.moveTo(g.state.room);
  await play(g,['e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird',
    'open paper bird','w','buy crumbs','feed birds','take ruby','n','push pram','push pram',
    'wait','throw ball at tree','take umbrella','push pram','open pram','enter pram',
    'open umbrella','take paper bird','take gnomon','enter water','enter door',
    'n','ne','move log','take splinter','e','u']);
  await returnWithJapanSpade(g);
  await play(g,['n','ne','se','se','e','n','open crypt with spade','take shroud','wear shroud',
    'take bandage','take silver coin','s','e','w','u','pull lever','turn ring to second symbol',
    'turn ring to seventh symbol','push lever','d','sw']);
  for(let i=0;i<12&&!ferryView(g.state).docked;i++)await play(g,['look']);
  await play(g,['enter dory','give silver coin to oarsman','s','throw bandage through door',
    'throw spade through door','throw splinter through door','enter door']);
  assert.equal(g.state.room,'shack');
  return g.serialize();
}

let commonArrival;
async function resume(save){
  const g=createPrologueSession();
  commonArrival??=enterShack();
  assert.ok(await g.deserialize(structuredClone(save||await commonArrival)));
  return g;
}
async function step(g,input,points=0){
  const {turns,score}=g.state,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(input);
  assert.equal(g.state.turns,turns+1,input);assert.equal(g.state.score,score+points,input);
  return lines;
}

test('棚屋五拍清点地面、翻书、捡纸和观察；中断重载后可在同一时刻下两段梯',async()=>{
  let g=await resume(),s=g.state;
  assert.equal(desertClockView(s).seconds,17925);
  assert.deepEqual(shackFloorItems(s),['paperback','splinter','spade','bandage']);
  const [floor]=await step(g,'examine floor');
  assert.match(floor,/a book, a splinter \(providing light\), a spade and a bandage on the floor/);
  assert.doesNotMatch(floor,/slip|bookmark|纸片|书签/);
  await step(g,'take all');
  assert.deepEqual(shackFloorItems(s),[]);assert.equal(s.itemAt('slip'),'paperback');
  const opened=await step(g,'turn page');
  assert.match(opened[0],/falls out/);assert.match(opened[1],/flip through/);
  assert.deepEqual(shackFloorItems(s),['slip']);
  g=await resume(g.serialize());s=g.state;
  await step(g,'take all',1);await step(g,'examine diagram',3);
  assert.equal(desertClockView(s).seconds,18000);assert.ok(s.carrying('slip'));
  assert.ok(s.hasFlag('paperback_open'));
  await play(g,['w','d','d']);assert.equal(s.room,'base_of_tower');assert.equal(desertClockView(s).seconds,18045);
  for(const id of ['paperback','slip','splinter','spade','bandage'])assert.ok(s.carrying(id),id);
});

test('查看、搜索地板随实物放落顺序更新，开书落页排首；低头看不盘点',async()=>{
  let g=await resume();
  const [floor]=await step(g,'search floor');
  assert.equal((await step(g,'查看地板'))[0],floor);
  assert.match((await step(g,'look down'))[0],/Little can be seen/);
  await step(g,'open book');
  assert.deepEqual(shackFloorItems(g.state),['slip','paperback','splinter','spade','bandage']);
  assert.match((await step(g,'examine the ground'))[0],/a slip of cardboard, a book, a splinter/);
  await step(g,'take bandage');await step(g,'drop bandage');
  g=await resume(g.serialize());
  assert.deepEqual(shackFloorItems(g.state.serialize()),['bandage','slip','paperback','splinter','spade']);
  await step(g,'take book');await step(g,'drop book');
  assert.deepEqual(shackFloorItems(g.state),['paperback','bandage','slip','splinter','spade']);
  await step(g,'take all',1);
  assert.match((await step(g,'look at floor'))[0],/nothing unusual on the floor/);
});

test('翻页别名遵守手持、口袋和书的开合状态；夹回纸片后恢复仍只有一张',async()=>{
  for(const input of ['turn page','turn the pages','search book','look inside the paperback','翻一页']){
    const g=await resume(),s=g.state;
    assert.match((await step(g,input))[0],/holding the book/);
    assert.equal(s.itemAt('slip'),'paperback');assert.equal(s.hasFlag('paperback_open'),false);
    await step(g,'take book');await step(g,'put book in pocket');
    assert.match((await step(g,input))[0],/pocket first/);
    assert.equal(s.itemAt('slip'),'paperback');
    await step(g,'take book');await step(g,input);
    assert.match((await step(g,input))[0],/flip through/);
    await step(g,'take slip',1);await step(g,'put slip in book');await step(g,input);
    assert.equal(s.itemAt('slip'),'paperback');
    await step(g,'close book');const again=await resume(g.serialize());
    await step(again,input);assert.equal(again.state.itemAt('slip'),'shack');
    await step(again,'take slip');assert.equal(again.state.score,s.score);
  }
  for(const room of ['cottage','tower_platform','bathroom'])
    for(const cmd of ['examine floor','turn page','search book','look inside book','look down'])
      assert.equal(parseShackInspection({room},cmd),null);
});

test('地板近看只让可见的实物响应，方向切换与触碰指向同一件，收据不吞掉失败',async()=>{
  const {boardStep,boardView,boardHit,floorReceipt}=await import('../shack-floor.js');
  const g=await resume();
  for(const rows of [[0,288],[0,90],[116,288]]){
    const view=boardView(g.state,'examine floor',rows,false);
    assert.equal(view.items.length,4);
    assert.ok(!view.items.some(o=>o.id==='slip'));
    assert.equal(boardHit(view,{x:8,y:10}),undefined);
    for(const {x,y,id,command} of view.items){
      const p={x:view.x+x*view.scale,y:view.y+y*view.scale};
      assert.equal(boardHit(view,p),command,id);
      const next=boardStep(view,id,1);
      assert.equal(boardStep(view,next.id,-1).id,id);
    }
  }
  assert.deepEqual(floorReceipt(['平装书：你拿起了书。','木片：你拾起了木片。','铲子：你拿不下更多东西了。','绷带：你拾起了绷带。']),
    ['你拾起了平装书、木片。','铲子：你拿不下更多东西了。','你拾起了绷带。']);
});
