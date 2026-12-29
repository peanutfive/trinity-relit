import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,retrieveGlasses,go,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';
import {shelterView,sawCase} from '../shed-optics.js';
import {lensPage,shelterBirdPose} from '../shed-optics-art.js';
import {desertClockView} from '../desert-clock.js';
import {keyChoices,steelKey} from '../shed-key.js';
import {placeShedKey,keyJourney,sampleKeyJourney} from '../shed-key-motion.js';
import {SCENES} from '../scene-manifest.js';

const room='tower_roadside_shed';
async function arrive(){
  const e=await retrieveGlasses();
  await go(e,'run sw','southern_foothills',10);
  await go(e,'run s','southern_dirt_road',20);
  await go(e,'nw','tower_far_south_highway',1);
  await go(e,'run s',room,10);
  return e;
}
async function act(e,cmd){
  const messages=[];
  e.ui.text=e.ui.system=t=>messages.push(t);
  const t=e.state.turns;
  await e.processInput(cmd);
  assert.equal(e.state.turns,t+1);
  return messages;
}
function look(s,heldItem){
  const marks=getHotspots(s,{heldItem});
  const target=pointerTarget(marks,{x:415,y:119});
  assert.equal(target.id,room+':shelter');
  return resolveInteraction(s,target,{heldItem});
}
test('从风车潜水取镜沿山麓到棚后，肉眼看不清，举镜首见得三分，重看与重新对焦不再记分',async()=>{
  let e=await arrive();
  const score=e.state.score;
  assert.equal(look(e.state,null),'examine shelter');
  assert.match((await act(e,'look inside shelter')).join(' '),/can.t see much detail/);
  assert.equal(e.state.score,score);assert.ok(!e.state.hasFlag(sawCase));
  assert.equal(look(e.state,'binoculars'),shelterView);
  const first=await act(e,shelterView);
  assert.match(first[0],/focus the binoculars on the shelter/);
  assert.match(first[1],/similar to the one you saw under the tower/);
  for(const language of [0,1]){
    assert.deepEqual(first.slice(0,4).map(m=>lensPage(m.split('\n\n')[language])),['room','case','bird',null]);
  }
  assert.equal(e.state.score,score+3);assert.ok(e.state.hasFlag(sawCase));
  assert.ok(!e.state.has('key_padlock'));
  e=await restore(e.serialize());
  const again=(await act(e,'用望远镜看掩体')).join(' ');
  assert.match(again,/lying across the floor.*steel key.*cranes its neck/s);
  assert.doesNotMatch(again,/focus the binoculars|score just went up/);
  await act(e,'look at roadrunner through binoculars');
  assert.match((await act(e,'look at the bunker through the binoculars'))[0],/focus the binoculars/);
  assert.equal(e.state.score,score+3);
});
test('无镜时只给出一般观察，裸眼和远望分开，拿在手里与佩戴均能对焦',async()=>{
  const g=await atTower();
  for(let i=0;i<4;i++)await g.processInput('run s');
  assert.equal(g.state.room,room);
  assert.equal(look(g.state,'binoculars'),'examine shelter');
  const score=g.state.score;
  assert.match((await act(g,shelterView))[0],/can't look through that/);
  assert.equal(g.state.score,score);assert.ok(!g.state.hasFlag(sawCase));
  const e=await arrive();
  await act(e,'wear binoculars');
  assert.ok(e.state.wearing('binoculars'));
  assert.equal(look(e.state,'binoculars'),shelterView);
  assert.match((await act(e,shelterView)).join(' '),/steel key/);
  assert.ok(e.state.wearing('binoculars'));
});
test('最后一分钟初见和重看各耗十五秒，读档后仍保留焦距、持镜和分数',async()=>{
  let e=await arrive();
  while(desertClockView(e.state).seconds<19740)await act(e,'look');
  const score=e.state.score;
  for(const t of [19755,19770,19785]){
    const lines=await act(e,shelterView);
    assert.equal(lines[0].includes('focus the binoculars'),t===19755);
    assert.ok(lines.some(line=>lensPage(line)==='bird'));
    e=await restore(e.serialize());
    assert.equal(e.state.score,score+3);
    assert.equal(desertClockView(e.state).seconds,t);
    assert.ok(e.state.carrying('binoculars'));
  }
  await e.processInput(shelterView);
  assert.ok(e.state.dead);
  assert.equal(shelterBirdPose(0).lean,0);
  assert.ok(shelterBirdPose(.6).lean>shelterBirdPose(Infinity).lean);
});

test('第一次举镜之前钢钥匙不可见，辨认后可请走鹃取回，指向比轻声请求多一拍',async()=>{
  const game=await arrive(),s=game.state,score=s.score,t=s.turns;
  assert.deepEqual(keyChoices(s,shelterView),[]);
  for(const cmd of ['ask roadrunner for key','point at key','take steel key'])await game.processInput(cmd);
  assert.equal(s.score,score);assert.equal(s.turns,t);assert.ok(!s.itemAt(steelKey));
  await act(game,shelterView);
  const seen=game.serialize(),[detail,point,ask]=keyChoices(s,shelterView);
  assert.match((await act(game,detail.command)).join(' '),/dangling from the open box/);
  assert.match((await act(game,'take key')).join(' '),/couldn't do that/);
  for(const action of [ask,point]){
    const e=await restore(seen);
    await e.processInput(action.command);
    assert.equal(e.state.turns,t+1+Number(action===point));
    assert.ok(e.state.inRoom(steelKey));assert.equal(e.state.score,score+6);
    assert.deepEqual(keyChoices(e.state,shelterView),[]);
    const again=await restore(e.serialize());
    assert.doesNotMatch((await act(again,shelterView)).join(' '),/steel key|钢钥匙/);
    assert.match((await act(again,'take steel key')).join(' '),/pick up the steel key/);
    assert.ok(again.state.carrying(steelKey));assert.equal(again.state.score,score+7);
    await act(again,'drop steel key');await act(again,'拿起钢钥匙');
    assert.equal(again.state.score,score+7);
    assert.ok(again.state.carrying(steelKey));
  }
});

test('棚前远近两种站位都只有一把钥匙，从喙尖落地后可按 F 取走',async()=>{
  const game=await arrive();await act(game,shelterView);
  const seed=game.serialize();
  for(const x of [368,355.7]){
    const e=await restore(seed),s=e.state,player={x,y:156};
    const snap=()=>({...s.serialize(),visual:{player,hotspots:getHotspots(s)}});
    const before=snap();
    await e.processInput('ask roadrunner for key');
    placeShedKey(before,s,SCENES[room]);
    const after=snap(),motion=keyJourney(before,after);
    const goal=motion.goal;
    assert.ok(player.x-goal.x>=18);
    assert.ok(Math.abs(motion.end.x-goal.x)>18);
    const target=pointerTarget(after.visual.hotspots,{x:goal.x,y:goal.y});
    assert.equal(resolveInteraction(s,target,{heldItem:'binoculars'}),'take steel key');
    assert.equal(keyJourney(before,{...after,visual:{...after.visual,effects:false}}),null);
    for(let i=0;i<=100;i++){
      const f=sampleKeyJourney(motion,motion.duration*i/100);
      const count=Number(f.bird?.beakItem===steelKey)+f.props.length+Number(!f.hiddenItems.includes(steelKey));
      assert.equal(count,i>=62?1:0);
      if(i>40&&i<62)assert.equal(f.bird,null);
    }
    assert.equal(keyJourney(after,after),null);
    const back=await restore(e.serialize());
    assert.deepEqual(getHotspots(back.state).find(o=>o.itemId===steelKey).drawAt,goal.drawAt);
  }
});

test('带着钢钥匙北返，岔口存入口袋，南部公路取出，读档不改变时间和得分',async()=>{
  let e=await arrive();
  const score=e.state.score;
  await act(e,shelterView);
  await e.processInput('ask roadrunner for key');
  await act(e,'take steel key');
  const start=desertClockView(e.state).seconds;
  await e.processInput('run n');
  assert.equal(e.state.room,'tower_far_south_highway');
  assert.match((await act(e,'put steel key in pocket')).join(' '),/steel key in your pocket/);
  e=await restore(e.serialize());assert.ok(e.state.inPocket(steelKey));
  assert.match((await act(e,'examine steel key')).join(' '),/out of your pocket first/);
  await e.processInput('run n');
  assert.equal(e.state.room,'tower_south_highway');
  e=await restore(e.serialize());assert.ok(e.state.inPocket(steelKey));
  assert.equal(desertClockView(e.state).seconds,start+22*15);
  assert.match((await act(e,'take steel key from pocket')).join(' '),/out of your pocket/);
  assert.ok(e.state.carrying(steelKey));
  const checkpoint=e.serialize();
  assert.match((await act(e,'drop steel key')).join(' '),/Dropped/);
  assert.equal(getHotspots(e.state).filter(o=>o.itemId===steelKey).length,1);
  const older=e.serialize();
  older.state.counters.steel_key_x_tower_south_highway=102;
  older.state.counters.steel_key_y_tower_south_highway=224;
  const legacy=await restore(older);
  const key=getHotspots(legacy.state).find(o=>o.itemId===steelKey);
  assert.deepEqual(key.drawAt,[102,224]);
  assert.match((await act(e,'take steel key')).join(' '),/Taken/);
  assert.equal(e.state.score,score+7);
  await e.processInput('run n');
  assert.ok(e.state.dead);
  e=await restore(checkpoint);
  assert.ok(!e.state.dead&&e.state.carrying(steelKey));
  assert.equal(e.state.score,score+7);
});

test('持钢钥匙北返后保留岔口焦距，远塔、山脉、南北公路均可重新对焦',async()=>{
  const e=await arrive();
  await act(e,shelterView);await e.processInput('ask roadrunner for key');
  await act(e,'take steel key');await e.processInput('run n');
  const fork=e.serialize(),room='tower_south_highway';
  for(const [subject,at,code,detail] of [
    ['tower',[156,99],18,/searchlight/],
    ['mountains',[385,96],10,/barren and featureless/],
    ['road',[146,230],63,/much closer/],
  ]){
    const game=await restore(fork);
    const aim='look at '+(subject==='road'?'south road':subject)+' through binoculars';
    assert.match((await act(game,aim)).join(' '),/You focus/);
    await go(game,'run n',room,10);
    const back=await restore(game.serialize()),s=back.state;
    const point={x:at[0],y:at[1]},heldItem='binoculars';
    const target=pointerTarget(getHotspots(s,{heldItem}),point);
    assert.equal(target.id,room+':'+subject);
    const cmd=resolveInteraction(s,target,{heldItem});
    assert.equal(cmd,'look at '+subject+' through binoculars');
    assert.equal(s.cnt('binoculars_shore_target'),code);
    const again=(await act(back,cmd)).join(' ');
    assert.doesNotMatch(again,/You focus/);assert.match(again,detail);
    const next=subject==='tower'?'用望远镜看南北公路':'用望远镜看远塔';
    assert.match((await act(back,next)).join(' '),subject==='tower'?/focus the binoculars on the south road/:/focus the binoculars on the tower/);
    assert.ok(s.carrying('key_padlock'));assert.equal(s.score,fork.state.score);
    assert.equal(s.room,room);
  }
});

test('望远镜可以对准门槛，向里看与瞄准入口共用一次发现，不占用储物棚',async()=>{
  const e=await arrive(),s=e.state,score=s.score;
  const heldItem='binoculars',marks=getHotspots(s,{heldItem});
  const lip={x:405,y:135};
  assert.notEqual(pointerTarget(getHotspots(s),lip)?.id,room+':shelter');
  assert.equal(pointerTarget(marks,{x:113,y:130}).id,room+':shed');
  assert.equal(resolveInteraction(s,pointerTarget(marks,lip),{heldItem}),shelterView);
  for(const input of ['look at the entrance through binoculars','look in shelter through binoculars','用望远镜看掩体入口']){
    assert.match((await act(e,input)).join(' '),/steel key/);
    assert.equal(s.score,score+3);
  }
});
