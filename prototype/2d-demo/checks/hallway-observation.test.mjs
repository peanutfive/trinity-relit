import {desertClockView} from '../desert-clock.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {go,retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {hallwayChoices} from '../hallway-observation.js';
import {ranchDoorObservationChoices,ranchDoorDetailNoun} from '../ranch-door-inspection.js';

async function toHall(){
  const g=await retrieveGlasses();
  for(const [cmd,to,cost] of [['run w','se_ranch',10],['run w','sw_ranch',10],['open gate','sw_ranch',1],['ne','sw_yard',1]])
    await go(g,cmd,to,cost);
  return g;
}
async function act(g,cmd,to=g.state.room,cost=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  // Inside the house the roadrunner stays outside in the yard.
  const time=desertClockView(g.state).seconds,start=g.state.turns;
  await g.processInput(cmd);
  assert.equal(g.state.room,to,cmd);assert.equal(g.state.turns-start,cost,cmd);
  assert.equal(desertClockView(g.state).seconds-time,15*cost,cmd);
  assert.ok(g.state.wearing('watch')&&!g.state.dead);
  return lines.join(' ');
}
function point(g,x,y){
  const objects=getHotspots(g.state),target=pointerTarget(objects,{x,y});
  assert.ok(target,'target at '+[x,y]);
  assert.equal(nearbyTarget(objects,{x:target.x,y:target.y,face:'up'}).id,target.id);
  return keyboardInteraction(g.state,target).command;
}

test('外门两侧看门底、门后与越过门看都不打开门，真走到关门口不扣时间',async()=>{
  const g=await toHall();
  await act(g,'n','hallway');
  for(const room of ['hallway','kitchen']){
    if(room==='kitchen'){
      await act(g,'open door');await act(g,'e',room);await act(g,'close door');
    }
    const choice=ranchDoorObservationChoices(g.state,'look through outer door').find(a=>a.id==='outer-under');
    assert.equal(ranchDoorDetailNoun(g.state,choice.command),'outer door');
    for(const open of [false,true]){
      if(open)await act(g,'open outer door');
      assert.match(await act(g,choice.command),/under the outer door/);
      assert.match(await act(g,'look behind door'),open?/Little can be seen/:/door is closed/);
      assert.match(await act(g,'look over outer door'),open?/door is open/:/door is closed/);
      assert.equal(g.state.hasFlag('hallway_outer_door_open'),open);
      if(!open)await act(g,room==='hallway'?'e':'w',room,0);
    }
    await act(g,'close outer door');
  }
});

test('踏步的观察分支不下楼，地窖与台阶缺失不扣时间，冰库进出仍各一拍',async()=>{
  const g=await toHall();
  await act(g,'n','hallway');
  const [down,behind]=hallwayChoices(g.state,point(g,138,143));
  const [ice]=hallwayChoices(g.state,down.command);
  for(const cmd of [down.command,ice.command,'look under stairs','向楼梯下方看','查看冰库'])
    assert.match(await act(g,cmd),/Little can be seen/);
  assert.match(await act(g,behind.command),/nothing behind/);
  assert.match(await act(g,'look in stairs'),/inside a stairway/);
  for(const cmd of ['look in cellar','examine cellar','look under steps','查看地窖'])
    assert.match(await act(g,cmd,'hallway',0),/can't see/);
  assert.match(await act(g,'examine house','hallway',0),/Which house/);
  await act(g,'d','icehouse');assert.deepEqual(hallwayChoices(g.state,'examine stairs'),[]);
  await act(g,'u','hallway');await act(g,'n','back_yard');
});

test('走廊门两侧的门楣、开关、穿门、听声、澄清方向和旧档共用实际门态',async()=>{
  let g=await toHall();
  assert.match(await act(g,'in','hallway'),/step into the hallway/);
  for(const d of ['in','out'])assert.match(await act(g,d,'hallway',0),/Which way/);
  assert.match(await act(g,'e','hallway',0),/outer door is closed/);
  assert.match(await act(g,point(g,318,138)),/outer door is closed/);
  assert.match(await act(g,'look through door'),/outer door is closed/);
  assert.match(await act(g,'listen to outer door'),/outer door is silent/);
  await act(g,'open door');
  assert.match(await act(g,'look in outer door'),/Little can be seen/);
  assert.match(await act(g,'look e'),/outer door that way/);
  assert.match(await act(g,'enter kitchen'),/Which way/);
  await act(g,'e','kitchen');
  await act(g,'out','kitchen',0);
  assert.match(await act(g,'透过外门'),/Little can be seen/);
  await act(g,'close outer door');
  g=await restore(g.serialize());
  assert.match(await act(g,'w','kitchen',0),/outer door is closed/);
  assert.match(await act(g,point(g,41,150)),/is closed/);
  await act(g,'open outer door');await act(g,'w','hallway');
  await act(g,'n','back_yard');
  assert.match(await act(g,'look s'),/hallway that way/);
  assert.match(await act(g,'in','back_yard',0),/Which way/);
  assert.match(await act(g,'s','hallway'),/step into the hallway/);
  await act(g,'s','sw_yard');
});

test('下冰库时没有随身光源也能查看楼梯口。观察、上楼、触墙与无路的回合各自独立',async()=>{
  const g=await toHall();
  await act(g,'n','hallway');
  assert.equal(g.state.itemAt('splinter'),'underwater');
  assert.ok(!g.state.has('lantern'));
  assert.match(await act(g,'climb stairs'),/already at the top/);
  assert.match(await act(g,'look w'),/stairway that way/);
  assert.match(await act(g,point(g,115,123)),/sniggers/);
  assert.match(await act(g,point(g,138,143)),/leads down into the icehouse/);
  assert.match(await act(g,'examine steps','hallway',0),/any steps/);
  assert.match(await act(g,'go down stairs','icehouse'),/Gray light seeps/);
  const save=g.serialize();
  for(const [cmd,pattern] of [['examine wall',/don't need/],['examine light',/any light/],['w',/no exit/],['down',/no exit/],['in',/already inside/],['up stairs',/verbs/]]){
    assert.match(await act(g,cmd,'icehouse',0),pattern,cmd);
  }
  assert.match(await act(g,point(g,440,67)),/leads up to the hallway/);
  assert.match(await act(g,point(g,215,54)),/cool and clammy/);
  assert.match(await act(g,'look down'),/floor/);
  assert.match(await act(g,'look w'),/unusual in that direction/);
  for(const cmd of ['e','out','u','climb stairs','go up stairs','爬上楼梯']){
    const restored=await restore(save);
    assert.match(await act(restored,cmd,'hallway'),/trudge up the stairway/);
  }
});
