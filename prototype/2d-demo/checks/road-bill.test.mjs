import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {shelterView} from '../shed-optics.js';
import {steelKey as key} from '../shed-key.js';
import {carriedByRoadrunner,keyRoad} from '../roadrunner-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {SCENES} from '../scene-manifest.js';
import {rememberCompanionDrops,settleAfterExchange} from '../roadrunner-layout.js';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';

const ask='ask roadrunner for key',give='give steel key to roadrunner';
const shed='tower_roadside_shed',beak='roadrunner_beak';
const snap=(s,player)=>({...s.serialize(),visual:{player:{...player},hotspots:getHotspots(s)}});
const bird=(s,heldItem)=>getHotspots(s,{heldItem}).find(o=>o.kind==='companion_bird');
async function visit(){
  const g=await atTower(),s=g.state;
  s.take('binoculars');
  for(let i=0;i<4;i++)await g.processInput('run s');
  assert.equal(s.room,shed);
  assert.equal(keyRoad(s),false);
  await g.processInput(shelterView);
  await g.processInput(ask);
  assert.ok(s.inRoom(key)&&keyRoad(s));
  await g.processInput('take steel key');
  assert.ok(s.carrying(key));
  return g;
}
async function check(g,cmd,where,cost){
  const s=g.state,t=s.turns,b=s.score;
  await g.processInput(cmd);
  assert.equal(s.turns-t,cost,cmd);
  assert.equal(s.score,b,cmd);
  assert.equal(s.itemAt(key),where,cmd);
  assert.equal(carriedByRoadrunner(s)===key,where===beak,cmd);
  assert.equal(getHotspots(s).filter(o=>o.itemId===key).length,Number(where===s.room),cmd);
}
test('口袋交给走鹃，沿两段公路随行，读档后只能取回一次',async()=>{
  const g=await visit();
  await check(g,'put key in pocket','pocket',1);
  await check(g,give,beak,1);
  for(const room of [shed,'tower_far_south_highway','tower_south_highway']){
    if(room!==shed)await check(g,'run n',beak,10);
    assert.equal(g.state.room,room);
    const saved=g.serialize(),h=await restore(saved),s=h.state;
    assert.equal(bird(s).visualOptions.beakItem,key);
    await check(h,'take all',beak,1);
    await check(h,resolveInteraction(s,bird(s)),'inventory',1);
    await check(h,resolveInteraction(s,bird(s,key),{heldItem:key}),beak,1);
    for(const [cmd,cost] of [[ask,0],['roadrunner, drop key',0],['point at key',1]]){
      const j=await restore(saved);
      await check(j,cmd,room,cost);
      await check(j,'take all','inventory',1);
    }
  }
});
test('喙中放下、地面再衔回及直接从喙中取回都有实际动作',async()=>{
  const g=await visit(),s=g.state,player={x:370,y:157,face:'right'};
  for(const [cmd,mode,where,cost] of [[give,'give',beak,1],[ask,'drop',shed,0],
    ['roadrunner, take key','fetch',shed,0],['take key','', 'inventory',1],[give,'give',beak,1],
    ['take steel key from roadrunner','take','inventory',1]]){
    const before=snap(s,player);
    await check(g,cmd,where,cost);
    rememberCompanionDrops(before,s,SCENES[shed]);
    settleAfterExchange(before,s,SCENES[shed],player,getHotspots(s));
    const motion=rubyExchange(before,snap(s,player),cmd);
    if(!mode){assert.equal(motion,null);continue;}
    assert.equal(motion?.mode,mode,cmd);
    assert.equal(motion.id,key);
    assert.ok(sampleExchange(motion,motion.duration).done);
  }
});
