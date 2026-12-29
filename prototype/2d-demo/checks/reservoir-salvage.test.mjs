import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {cargoTooHeavy} from '../reservoir-salvage.js';
import {keyboardInteraction} from '../interaction-context.js';
import {cycleGardenTarget} from '../garden-interaction.js';
import {pointerTarget} from '../interaction-targets.js';

const pool='reservoir',bottom='underwater';
const items=['cage','binoculars','spade','splinter','ruby','bandage'];
async function dive({lit=true}={}){
  const g=await atTower();
  // The recorded 64 pickup permutations start with both garments worn.
  g.state.wear('shroud');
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

test('初潜能分别触及水下目镜与散物，用一次呼吸捞起，超重物仍留底',async()=>{
  const g=await dive(),s=g.state,spots=getHotspots(s);
  const lens=pointerTarget(spots,{x:323,y:154});
  assert.equal(lens.itemId,'binoculars');
  assert.equal(keyboardInteraction(s,lens).command,'take binoculars');
  const group=cycleGardenTarget(spots,lens,lens.id);
  assert.equal(group,lens.alternate);
  assert.equal(keyboardInteraction(s,group).command,'take all');
  const turns=s.turns,score=s.score;
  await act(g,keyboardInteraction(s,group).command);
  assert.equal(s.turns,turns+1);assert.equal(s.score,score+1);
  assert.deepEqual(s.roomItems().sort(),['bandage','ruby']);
  assert.equal(s.cnt('reservoir_breath'),2);
  const dark=await dive({lit:false});
  assert.ok(!getHotspots(dark.state).some(o=>o.alternate||o.itemId));
});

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
  assert.match(await act(g,'take all'),/too dark/);
  assert.equal(g.state.cnt('reservoir_breath'),2);
  assert.equal(g.state.itemAt('binoculars'),bottom);
});

test('有光时水底看到的绷带和上岸后交给走鹃的是同一条灰布',async()=>{
  const g=await dive();
  assert.match(await act(g,'examine bandage'),/broad strip of gray cloth.*宽宽的灰布/s);
  assert.ok(g.state.inRoom('bandage'));
});

test('从木台落下的纸只有一份，整批打捞保留折叠状态，乘鸟后不再凭空出现',async()=>{
  for(const form of ['paper bird','piece of paper','destroyed']){
    const g=await atTower(),s=g.state;
    if(form!=='destroyed')s.take('paper_bird');else s.destroy('paper_bird');
    if(form==='piece of paper')s.setFlag('bird_unfolded');
    s.wear('shroud');s.toPocket('credit_card');
    for(const id of ['bandage','splinter','ruby'])s.take(id);
    for(const cmd of ['run se','run se','run e','run e','run se','u','take binoculars','d'])await g.processInput(cmd);
    const objects=getHotspots(s).filter(o=>o.itemId),light=objects.find(o=>o.itemId==='splinter');
    for(const o of objects){
      assert.equal(pointerTarget(objects,o.pointerShape),o);
      assert.ok(Math.hypot(o.x-light.x,o.y-light.y)<70,o.itemId);
    }
    const bird=objects.find(o=>o.itemId==='paper_bird');
    assert.equal(bird?.label,form==='destroyed'?undefined:form==='paper bird'?'纸鸟':'纸片');
    await act(g,'examine bottom');
    const lines=await act(g,'打捞散物');
    if(bird)assert.ok(lines.includes('The '+form+': Taken.'));
    else assert.doesNotMatch(lines,/paper/);
    assert.equal(s.itemAt('paper_bird'),bird?'inventory':'destroyed');
    assert.equal(s.hasFlag('bird_unfolded'),form==='piece of paper');
    assert.ok(s.wearing('watch')&&s.wearing('shroud')&&s.inPocket('credit_card'));
    assert.deepEqual(s.roomItems(),[]);
    const copy=await restore(g.serialize());
    await act(copy,'u',pool);
    assert.equal(copy.state.itemAt('paper_bird'),s.itemAt('paper_bird'));
  }
});

test('从装配室带来的工具与笼子同受重量限制，挂镜再潜可取，黑暗中不能凭名字找回',async()=>{
  const g=await atTower(),s=g.state;
  s.wear('shroud');
  for(const id of ['cage','splinter','bandage','ruby','screwdriver'])s.take(id);
  for(const cmd of ['run se','run se','run e','run e','run se','u','take binoculars','d'])await g.processInput(cmd);
  assert.match(await act(g,'take all'),/screwdriver: Your load is too heavy/);
  assert.deepEqual(s.roomItems(),['screwdriver']);
  assert.match(await act(g,'take screwdriver'),/too heavy/);
  await act(g,'wear binoculars',pool);
  await act(g,'d');
  const saved=await restore(g.serialize());
  assert.match(await act(g,'take screwdriver'),/Taken/);
  assert.match(await act(saved,'take all'),/The screwdriver: Taken/);
  assert.ok(g.state.carrying('screwdriver')&&saved.state.carrying('screwdriver'));
  const dark=await dive({lit:false});
  dark.state.placeItem('screwdriver',bottom);
  for(const cmd of ['examine screwdriver','take screwdriver','拿起螺丝刀','take all']){
    assert.match(await act(dark,cmd,bottom,cmd==='take all'?1:0),/too dark/);
    assert.ok(dark.state.inRoom('screwdriver'));
  }
});

test('手里的腕表、裹尸布和信用卡能随同落水，但捞起时不会自行穿戴或装入口袋',async()=>{
  const g=await atTower(),s=g.state;
  for(const id of ['watch','shroud','credit_card','bandage','splinter'])s.take(id);
  for(const cmd of ['run se','run se','run e','run e','run se','u','take binoculars','d'])await g.processInput(cmd);
  const lines=await act(g,'take all');
  assert.match(lines,/wristwatch: Taken.*burial shroud: Taken.*credit card: Taken/s);
  for(const id of ['watch','shroud','credit_card'])assert.ok(s.carrying(id));
});
