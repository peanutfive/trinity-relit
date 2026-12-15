import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';
import {gateFlag} from '../southeast-gate.js';
import {activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {ROOMS} from '../ranch-story.js';

const east='se_ranch',inside='se_yard',west='sw_ranch',bank='south_reservoir';
async function enter(){
  const g=await retrieveGlasses();
  await go(g,'run w',east,10);
  return g;
}
async function at(g,cmd,cost=1){
  const text=[];g.ui.text=t=>text.push(t);
  await go(g,cmd,g.state.room,cost);
  return text.join(' ');
}
const lens=target=>'look at '+target+' through binoculars';

test('东南角小路与石墙各有焦点，不在场的水库、风车和平台不会暗耗时间或改变对焦',async()=>{
  let g=await enter();
  assert.match(await at(g,'examine house'),/attached to the front/);
  assert.match(await at(g,'观察石墙'),/three or four feet/);
  assert.match(await at(g,'examine path'),/Paths follow/);
  assert.match(await at(g,lens('road')),/focus the binoculars on the path/);
  for(const noun of ['water','reservoir','cement reservoir','windmill','deck','foothills','stairway','southwest corner']){
    for(const cmd of ['examine '+noun,lens(noun)])assert.match(await at(g,cmd,0),/can't see|referring/);
  }
  assert.doesNotMatch(await at(g,'用望远镜看小径'),/You focus/);
  assert.match(await at(g,lens('wall')),/focus the binoculars on the stone wall/);
  g=await restore(g.serialize());
  await go(g,'run e',bank,10);await go(g,'run w',east,10);
  assert.doesNotMatch(await at(g,lens('stone wall')),/You focus/);
  assert.match(await at(g,'look nw'),/iron gate/);
  assert.match(await at(g,'look n'),/desert/);
});

test('东南铁门两面同一叶，闭门后所有方向免费，存读保留门态和走过的路',async()=>{
  let g=await enter();
  for(const [id,dir,alias,next] of [[east,'nw','in',inside],[inside,'se','out',east]]){
    assert.match(await at(g,'examine gate'),/iron gate is open/);
    assert.match(await at(g,'open gate'),/already open/);
    assert.match(await at(g,'look through gate'),/Little can be seen/);
    assert.match(await at(g,'close iron gate'),/close the iron gate/);
    assert.match(await at(g,'close gate'),/already closed/);
    g=await restore(g.serialize());
    assert.match(await at(g,'look in gate'),/iron gate is closed/);
    assert.match(await at(g,'listen to gate'),/iron gate is silent/);
    assert.match(await at(g,'look'),/a closed iron gate/);
    assert.ok(g.state.hasFlag(gateFlag));
    assert.match(await at(g,alias,0),/iron gate is closed/);
    assert.match(await at(g,dir,0),/iron gate is closed/);
    const exits=g.currentRoom().exits(g.state);
    assert.equal(exits[dir].rememberedTo,id===inside?east:undefined);
    assert.ok(!sceneExits(id,g.state,ROOMS).some(e=>e.dir===dir));
    const seen=await at(g,lens('gate'));
    if(id===east)assert.match(seen,/focus the binoculars on the iron gate/);
    else assert.doesNotMatch(seen,/You focus/);
    assert.match(await at(g,'open iron gate'),/open the iron gate/);
    await go(g,dir,next,1);
  }
  await go(g,'in',inside,1);await go(g,'out',east,1);
});

test('两面门把与铁门独立。闭门后原门洞不可穿，原来敞开门叶的遮挡消失，各处来路仍连通',async()=>{
  const g=await enter();
  for(const [id,open,shut,lip] of [[east,[171,77],[219,81],[207,89]],[inside,[311,166],[393,193],[375,200]]]){
    const s=g.state;
    for(const closed of [false,true]){
      const scene=activeSceneLayout(id,s);
      const spots=getHotspots(s);
      const [x,y]=closed?shut:open;
      const handle=pointerTarget(spots,{x,y});
      assert.equal(handle.id,id+':gate-handle');
      assert.equal(nearbyTarget(spots,{x:handle.x,y:handle.y,face:'up'}).id,handle.id);
      assert.equal(isBlocked(scene,...lip),closed);
      if(id===inside)assert.equal(scene.occluders.some(o=>o.material==='iron-bars'),!closed);
      for(const arrival of Object.values(scene.sourceArrivals)){
        assert.ok(findPath(scene,arrival,handle).length,id);
      }
      await at(g,keyboardInteraction(s,handle).command);
    }
    if(id===east)await go(g,'nw',inside,1);
  }
});

test('沿墙西行再折返，路与石墙连续，沿途两座铁门相互独立',async()=>{
  const g=await enter();
  await at(g,lens('path'));await go(g,'run w',west,10);
  assert.doesNotMatch(await at(g,lens('road')),/You focus/);
  assert.match(await at(g,'examine gate'),/iron gate is closed/);
  assert.match(await at(g,'look ne'),/iron gate/);
  assert.match(await at(g,lens('gate')),/focus the binoculars on the iron gate/);
  await go(g,'run e',east,10);
  assert.match(await at(g,lens('gate')),/focus the binoculars on the iron gate/);
  assert.match(await at(g,'examine gate'),/iron gate is open/);
});

test('西南院门关闭时四个别名都不扣时，穿过同一扇门保留焦距，墙内可辨认走廊',async()=>{
  const g=await enter(),yard='sw_yard';
  await go(g,'run w',west,10);
  for(const command of ['ne','in'])assert.match(await at(g,command,0),/iron gate is closed/);
  assert.match(await at(g,'look through gate'),/iron gate is closed/);
  assert.match(await at(g,'examine house'),/cheap tin roof/);
  assert.match(await at(g,lens('gate')),/focus the binoculars on the iron gate/);
  await at(g,'open iron gate');
  await go(g,'ne',yard,1);
  assert.doesNotMatch(await at(g,lens('gate')),/You focus/);
  assert.match(await at(g,'look in gate'),/Little can be seen/);
  await at(g,'close gate');
  const restored=await restore(g.serialize());
  for(const command of ['sw','out'])assert.match(await at(restored,command,0),/iron gate is closed/);
  assert.match(await at(restored,'examine house'),/A hallway opens to the north/);
  assert.match(await at(restored,'look n'),/the hallway/);
  assert.match(await at(restored,'look ne'),/the ranch house/);
  assert.match(await at(restored,'look sw'),/the iron gate/);
  assert.match(await at(restored,'look s'),/the stone wall/);
  assert.match(await at(restored,'examine water',0),/referring/);
  assert.match(await at(restored,lens('ground')),/won't focus that closely/);
  await at(restored,'open gate');
  assert.match(await at(restored,lens('wall')),/focus the binoculars on the stone wall/);
  await go(restored,'out',west,1);
  assert.doesNotMatch(await at(restored,lens('wall')),/You focus/);
});
