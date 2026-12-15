import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';
import {wallChoice} from '../ranch-wall.js';

async function fromHall(){
  const g=await retrieveGlasses();
  for(const [cmd,to] of [['nw','front_yard'],['w','front_deck'],['n','ne_yard'],['open door','ne_yard'],
    ['w','bedroom'],['w','spare_room'],['open screen door','spare_room'],['w','back_yard'],['s','hallway'],['s','sw_yard']])
    await go(g,cmd,to,1);
  return g;
}
async function check(g,cmd,pattern,cost=1,target=g.state.room){
  const lines=[];g.ui.text=t=>lines.push(t);
  await go(g,cmd,target,cost);
  assert.match(lines.join(' '),pattern,cmd);
}

test('南墙内两院沿小径互通，朝侧面看见石墙，只有西南院能看见走廊',async()=>{
  const g=await fromHall();
  for(const [dir,x,y] of [['e',361,170],['w',138,186]]){
    const s=g.state,west=dir==='e';
    const spots=getHotspots(s),spot=pointerTarget(spots,{x,y},{padding:5});
    assert.equal(spot.id,s.room+':ground');
    assert.equal(keyboardInteraction(s,nearbyTarget(spots,spot)).command,'examine ground');
    for(const entry of Object.values(SCENES[s.room].sourceArrivals))assert.ok(findPath(SCENES[s.room],entry,spot)?.length);
    assert.ok(!getHotspots(s,{heldItem:'binoculars'}).some(o=>o.id===spot.id));
    await check(g,'look '+dir,/stone wall that way/);
    await check(g,'examine hallway',west?/Little can be seen/:/see any hallway/,west?1:0);
    await check(g,'look outside',/already outside/);
    await check(g,'低头看',/roadrunner on the ground/);
    await go(g,dir,west?'se_yard':'sw_yard',1);
  }
  await go(g,'n','hallway',1);
  assert.equal(wallChoice(g.state,'examine wall'),false);
});

for(const [yard,outside,out,back,flag] of [
  ['sw_yard','sw_ranch','sw','ne','sw_yard_iron_gate_open'],
  ['se_yard','se_ranch','se','nw','se_yard_iron_gate_closed'],
]){
  for(const toggled of [false,true])test(yard+(toggled?' 切换门态':' 初始门态')+'，翻墙往返不会走门或移动地上的镜子',async()=>{
    let g=await fromHall();
    const west=yard==='sw_yard',open=west===toggled;
    if(!west)await go(g,'e',yard,1);
    if(toggled)await go(g,open?'open gate':'close gate',yard,1);
    const score=g.state.score;
    assert.equal(wallChoice(g.state,'examine wall'),true);
    for(const input of ['examine gate','look over wall','look at wall through binoculars'])assert.equal(wallChoice(g.state,input),false);
    if(!open)await check(g,out,/iron gate is closed/,0);
    await check(g,'enter gate',/impossible/);
    await check(g,'climb wall',/too narrow/);
    await check(g,'look behind wall',/nothing behind/);
    await check(g,'listen to wall',/silent/);
    await check(g,'触摸石墙',/Fiddling/);
    await check(g,'look through wall',west?/southwest corner/:/southeast corner/);
    await check(g,'look at wall through binoculars',/focus the binoculars on the stone wall/);
    await check(g,'drop binoculars',/You drop the pair/);
    await check(g,'look down',/pair of binoculars and a roadrunner/);
    await check(g,toggled?'climb over the stone wall':'jump over wall',/presence of the iron gate/,1,outside);
    g=await restore(g.serialize());
    assert.equal(g.state.itemAt('binoculars'),yard);
    assert.equal(g.state.hasFlag(flag),toggled);
    assert.equal(g.state.hasFlag(flag+'_crossed'),false);
    assert.equal(g.state.cnt('binoculars_shore_target'),4);
    await check(g,'look down',/roadrunner on the ground/);
    await check(g,'examine gate',open?/gate is open/:/gate is closed/);
    if(!open)await check(g,back,/iron gate is closed/,0);
    await check(g,toggled?'翻过石墙':'leap over wall',/clamber over/,1,yard);
    assert.equal(g.state.hasFlag(flag),toggled);
    assert.equal(g.state.hasFlag(flag+'_crossed'),false);
    await check(g,'examine ground',/roadrunner and a pair of binoculars/);
    await check(g,'take binoculars',/^Taken\./);
    assert.equal(g.state.score,score);
    if(!open)await go(g,'open gate',yard,1);
    await go(g,out,outside,1);await go(g,back,yard,1);
    assert.equal(g.state.carrying('binoculars'),true);
    if(!west)assert.ok(g.state.hasFlag(flag+'_crossed'));
  });
}
