import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {flytrapTarget} from '../north-bog-flytrap-art.js';
import {northBogTrapView} from '../north-bog-flytrap.js';
import {roomArrival} from '../arrivals.js';
import {activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {exitDistance,findPath,isBlocked} from '../world.js';

const tick=s=>s.cnt('vertex_shadow_tick');
const band=s=>getHotspots(s).find(o=>o.id==='north_bog:shadow');

async function arrive(flip=false,{takeWood=false}={}){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),
    location(){},inventory(){},userInput(){}}});
  async function input(command){
    lines.length=0;
    await game.processInput(command);
    return lines.join('\n');
  }
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(flip)for(const dir of 's se w n u s d e nw n'.split(' '))await input(dir);
  await input(flip?'e':'w');
  const s=game.state;
  assert.equal(s.room,'south_bog');
  assert.equal(s.flipped,flip);
  if(takeWood){
    await input('move log');
    await input('take splinter');
    assert.ok(s.has('splinter'));
  }
  s.setCnt('vertex_shadow_tick',38);
  await input('follow shadow');
  assert.equal(s.room,'north_bog');
  assert.equal(tick(s),39);
  return {game,input};
}

test('北沼五条小径与三处障碍在两面各归其位，手动碰壁不花回合',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await arrive(flip),start=game.serialize();
    const exits={n:'promontory',s:'south_bog',[flip?'w':'e']:'chasms_brink',
      [flip?'sw':'se']:'bottom_of_stairs',[flip?'se':'sw']:'waterfall'};
    for(const [dir,to] of Object.entries(exits)){
      await game.deserialize(structuredClone(start));
      await input(dir);
      assert.equal(game.state.room,to,dir);
      assert.equal(tick(game.state),40,dir);
      if(to==='bottom_of_stairs'){
        await input(flip?'ne':'nw');
        assert.equal(game.state.room,'north_bog');
        assert.equal(tick(game.state),41);
      }
    }
    await game.deserialize(structuredClone(start));
    for(const [dir,response] of [[flip?'nw':'ne',/树/],[flip?'ne':'nw',/峭壁/],[flip?'e':'w',/峭壁/]]){
      assert.match(await input(dir),response);
      assert.equal(game.state.room,'north_bog');
      assert.equal(tick(game.state),39);
    }
  }
});

test('第64刻追到树前，读回后第65刻才能横走到深渊边，最后一拍离开以目的地结算',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await arrive(flip);
    const s=game.state,score=s.score;
    for(const cmd of ['examine shadow','examine tip','examine point'])await input(cmd);
    assert.equal(tick(s),39);
    for(const at of [45,64]){
      game.state.setCnt('vertex_shadow_tick',at);
      const save=game.serialize(),diagonal=flip?'nw':'ne';
      const before=game.state.turns;
      assert.match(await input(diagonal),/树/);
      assert.equal(game.state.turns,before);
      assert.match(await input('follow shadow'),flip?/西北[\s\S]*树/:/东北[\s\S]*树/);
      assert.equal(game.state.room,'north_bog');
      assert.equal(game.state.turns,before+1);
      assert.equal(tick(game.state),at+1);
      await game.deserialize(structuredClone(save));
      assert.match(await input('examine shadow'),flip?/西北/:/东北/);
      assert.equal(tick(game.state),at+1);
      if(at===64)assert.equal(keyboardInteraction(game.state,band(game.state)).command,'examine shadow');
    }
    for(const at of [65,70]){
      const r=game.state;
      r.setCnt('vertex_shadow_tick',at);
      const checkpoint=game.serialize();
      await input('follow shadow');
      assert.equal(game.state.room,'chasms_brink');
      assert.equal(tick(game.state),at+1);
      assert.equal(game.state.score,score);
      const scene=activeSceneLayout('chasms_brink',game.state);
      const exits=sceneExits('chasms_brink',game.state,game.rooms);
      const landing=roomArrival(scene,{fromRoom:'north_bog',direction:flip?'w':'e',exits});
      assert.ok(landing.matched);
      assert.equal(landing.entrance,flip?'e':'w');
      assert.equal(isBlocked(scene,landing.x,landing.y),false);
      assert.ok(exits.every(exit=>exitDistance(exit,landing)>exit.radius));
      await input(landing.entrance);
      assert.equal(game.state.room,'north_bog');
      await game.deserialize(structuredClone(checkpoint));
    }
    await input('examine shadow');
    assert.equal(tick(game.state),71);
    assert.equal(band(game.state),undefined);
    await input('examine shadow');
    assert.equal(tick(game.state),71);
  }
});

test('等候最多四拍且不越过影变；锁住日晷时捕蝇草仍按自己的回合重开',async()=>{
  const {game,input}=await arrive(),s=game.state;
  for(const stop of [45,50,55,60,65,68,70,71]){
    let reply='';
    while(tick(s)<stop){
      const before=tick(s);
      reply=await input('wait');
      assert.ok(tick(s)>before && tick(s)<=Math.min(before+4,stop),before+'→'+tick(s));
      if(tick(s)<Math.min(before+4,stop))assert.match(reply,/肥皂泡/);
      if(tick(s)===stop && reply.includes('肥皂泡'))assert.match(reply,/肥皂泡[\s\S]*影子/);
    }
    assert.match(reply,/影子/);
    if(stop===45)assert.match(reply,/边缘[\s\S]*东北/);
    if(stop===65)assert.match(reply,/向东移/);
    if(stop===68)assert.match(reply,/快看不见/);
    if(stop===71)assert.match(reply,/消失在东/);
  }
  s.setCnt('vertex_shadow_tick',64);
  s.clearFlag('vertex_lever_up');
  assert.match(await input('follow shadow'),/不动/);
  assert.equal(s.room,'north_bog');
  await input('touch flytrap');
  assert.equal(northBogTrapView(s).open,false);
  const closed=game.serialize(),score=s.score;
  const run=async()=>{
    const r=game.state,stops=[];
    while(!northBogTrapView(r).open){
      const before=r.turns,remaining=northBogTrapView(r).remaining;
      const reply=await input('wait');
      const spent=r.turns-before;
      assert.ok(spent>0 && spent<=Math.min(4,remaining));
      assert.equal(tick(r),64);
      assert.doesNotMatch(reply,/影子缓缓/);
      stops.push(spent);
    }
    assert.equal(stops.reduce((a,b)=>a+b,0),9);
    assert.equal(r.score,score);
    return stops;
  };
  const first=await run();
  await game.deserialize(structuredClone(closed));
  assert.deepEqual(await run(),first);
});

test('北沼双面每刻的长影脚点可达，点击叶颚仍会选中捕蝇草',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await arrive(flip,{takeWood:true}),s=game.state,scene=activeSceneLayout(s.room,s);
    const plant=flytrapTarget(flip);
    assert.equal(plant.x,flip?196:284);
    for(let at=45;at<=70;at++){
      s.setCnt('vertex_shadow_tick',at);
      const shade=band(s),spots=[...getHotspots(s),plant],label=String(at)+(flip?' reflected':' normal');
      assert.ok(shade,label);
      assert.equal(isBlocked(scene,shade.x,shade.y),false,label);
      assert.ok(findPath(scene,scene.spawn,shade).length,label);
      assert.equal(nearbyTarget(spots,{x:shade.x,y:shade.y,face:'up'})?.id,shade.id,label);
      assert.equal(pointerTarget(spots,shade,{padding:10})?.id,shade.id,label);
      assert.equal(nearbyTarget(spots,{x:plant.x,y:plant.y,face:'up'})?.id,plant.id,label);
      const {x,y}=plant.pointerShape;
      assert.equal(pointerTarget(spots,{x,y},{padding:10})?.id,plant.id,label);
    }
    await input('drop splinter');
    for(const at of [51,52,53]){
      s.setCnt('vertex_shadow_tick',at);
      const spots=[...getHotspots(s),plant],item=spots.find(o=>o.itemId==='splinter');
      assert.ok(item);
      assert.equal(item.x,flip?251:229);
      assert.equal(pointerTarget(spots,{x:item.x,y:item.y-8},{padding:10})?.id,item.id);
    }
    await input('take splinter');
    assert.ok(s.has('splinter'));
  }
});

test('梯脚与深渊的两条进路，在断崖下沿原路都能返回，另两条通往坑沿和荒野',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await arrive(flip);
    await input(flip?'sw':'se');
    await input(flip?'nw':'ne');
    assert.equal(game.state.room,'under_cliff');
    const saved=game.serialize();
    for(const [dir,room] of [[flip?'se':'sw','bottom_of_stairs'],[flip?'e':'w','chasms_brink'],
      [flip?'w':'e','craters_edge'],[flip?'sw':'se','moor'],['s','the_bend']]){
      await game.deserialize(structuredClone(saved));
      await input(dir);
      assert.equal(game.state.room,room,dir);
      if(room==='chasms_brink'){
        await input(flip?'w':'e');
        assert.equal(game.state.room,'under_cliff');
      }
    }
  }
});
