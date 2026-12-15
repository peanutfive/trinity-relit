import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {cargoTooHeavy} from '../reservoir-salvage.js';

const pool='reservoir',bottom='underwater';
const items=['cage','binoculars','spade','splinter','ruby','bandage'];
async function dive({lit=true}={}){
  const g=await atTower();
  for(const id of ['cage','ruby','bandage'])g.state.take(id);
  if(lit)g.state.take('splinter');
  g.state.moveItem('lemming','cage');g.state.setFlag('cage_has_lemming');
  for(const cmd of ['run se','run se','run e','run e','run se','u','take binoculars','d'])await g.processInput(cmd);
  assert.equal(g.state.room,bottom);
  assert.equal(g.state.itemAt('dead_lemming'),'cage');
  return g;
}
async function act(g,cmd,room=bottom,delta=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  const start=g.state.turns,time=desertClockView(g.state).seconds;
  await g.processInput(cmd);
  assert.equal(g.state.room,room,cmd);
  assert.equal(g.state.turns-start,delta,cmd);
  assert.equal(desertClockView(g.state).seconds-time,15*delta,cmd);
  return lines.join(' ');
}

test('整批打捞只用一拍，重物留底，上岸卸下笼和铲后可以再潜取齐',async()=>{
  let g=await dive();
  const score=g.state.score;
  const observed=new Set();
  const floor=()=>getHotspots(g.state,{observed}).find(o=>o.id==='underwater:bottom').actions[0].command;
  await act(g,floor());
  observed.add('underwater:bottom');
  assert.equal(floor(),'take all');
  assert.match(await act(g,floor()),/birdcage: Taken.*pair of binoculars: Taken.*bandage: Your load is too heavy.*ruby: Your load is too heavy.*hold your breath/s);
  assert.equal(g.state.score,score+1);
  assert.deepEqual(g.state.roomItems().sort(),['bandage','ruby']);
  assert.match(await act(g,'take ruby',pool),/load is too heavy.*claw your way/s);
  g=await restore(g.serialize());
  await act(g,'out','edge_reservoir');
  for(const cmd of ['d','drop cage','drop spade'])await act(g,cmd,'south_reservoir');
  await act(g,'u','edge_reservoir');await act(g,'in',pool);await act(g,'d');
  assert.match(await act(g,'打捞散物'),/bandage: Taken.*ruby: Taken/);
  assert.equal(floor(),'examine bottom');
  assert.match(await act(g,'take all'),/To what are you referring/);
  assert.equal(g.state.itemAt('cage'),'south_reservoir');
  assert.equal(g.state.itemAt('dead_lemming'),'cage');
  assert.ok(g.state.carrying('binoculars')&&g.state.carrying('ruby')&&g.state.carrying('bandage'));
  assert.equal(g.state.score,score+1);
});

test('单拿最后一件和整批共用负重，第三拍拾取成功才浮起，重复拿镜不加分',async()=>{
  const g=await dive(),score=g.state.score;
  await act(g,'take binoculars');await act(g,'u',pool);await act(g,'d');
  assert.match(await act(g,'take binoculars'),/already holding/);
  await act(g,'take spade');
  assert.match(await act(g,'take bandage',pool),/bandage.*claw your way/s);
  assert.ok(g.state.carrying('bandage'));
  assert.equal(g.state.score,score+1);
  await act(g,'d');await act(g,'take birdcage');
  assert.match(await act(g,'take splinter'),/load is too heavy/);
  assert.equal(g.state.itemAt('splinter'),bottom);
});

test('闭笼六物的六十四种组合只有三种超重，改变最后拾取的物件不改变判定',async()=>{
  const g=await dive(),s=g.state;
  const refused=[];
  for(let mask=1;mask<64;mask++){
    const group=items.filter((_,i)=>mask&(1<<i));
    const checks=group.map(last=>{
      for(const id of items)s.moveItem(id,id!==last&&group.includes(id)?'inventory':bottom);
      return cargoTooHeavy(s,last);
    });
    assert.equal(new Set(checks).size,1,group.join(','));
    if(checks[0])refused.push(mask);
  }
  assert.deepEqual(refused,[31,47,63]);
});

test('戴镜不占手持负重，开笼单取笼中物，无光时无法整批拿取',async()=>{
  let g=await dive();
  await act(g,'take binoculars');await act(g,'wear binoculars');
  assert.doesNotMatch(await act(g,'take all',pool),/too heavy/);
  assert.ok(g.state.wearing('binoculars'));
  assert.equal(g.state.itemAt('dead_lemming'),'cage');
  assert.ok(items.every(id=>g.state.has(id)));
  g=await dive();await act(g,'open cage');
  assert.match(await act(g,'take all'),/The dead lemming: Taken/);
  assert.ok(g.state.carrying('dead_lemming'));
  g=await dive({lit:false});
  assert.match(await act(g,'take all',bottom,0),/too dark/);
  assert.equal(g.state.itemAt('binoculars'),bottom);
});

test('有光时水底看到的绷带和上岸后交给走鹃的是同一条灰布',async()=>{
  const g=await dive();
  assert.match(await act(g,'examine bandage'),/broad strip of gray cloth.*宽宽的灰布/s);
  assert.ok(g.state.inRoom('bandage'));
});
