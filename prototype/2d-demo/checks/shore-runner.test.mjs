import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {stepShoreRunner,shoreRunner,shoreReunion} from '../shore-runner.js';
import {sampleRoadrunnerBeat} from '../roadrunner-art.js';
import {createNarrativeDirector} from '../narrative.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked,findPath} from '../world.js';
import {recordCompanionArrival} from '../roadrunner-layout.js';
import {getHotspots} from '../interaction-catalog.js';

const scene=SCENES.south_reservoir;
const bird=s=>getHotspots(s).find(o=>o.kind==='companion_bird');
const step=(s,at,from,tracking=false,reduced=false)=>
  stepShoreRunner(s,scene,at,from,1/60,at!==from,tracking,reduced,()=>getHotspots(s));

async function arrive(){
  const game=await atTower(),s=game.state;
  for(const cmd of ['take ruby','give ruby to roadrunner','run se','run se','run e','s'])await game.processInput(cmd);
  assert.equal(s.room,'front_yard');
  const old=s.serialize();
  await game.processInput('se');
  assert.equal(s.room,'south_reservoir');
  const origin=scene.sourceArrivals.front_yard;
  recordCompanionArrival(old,s,scene,origin,'nw',getHotspots(s));
  return {game,s,origin};
}

test('沿岸追随只走岸路，宝石与热区跟脚，停在风车外，读回脚印无额外回合',async()=>{
  for(const reduced of [false,true]){
    const {game,s,origin}=await arrive(),start=s.serialize();
    let at=origin;
    const path=findPath(scene,at,[435,44]);
    let strides=0;
    const check=()=>{
      const b=bird(s);
      assert.ok(!isBlocked(scene,b.x,b.y),JSON.stringify([b.x,b.y]));
      assert.equal(b.visualOptions.beakItem,'ruby');
      assert.ok(b.depthY>b.y&&b.depthY<b.y+4);
      assert.equal(b.pointerShape.x,b.x);
      assert.equal(b.pointerShape.y,b.y-9);
      if(b.visualOptions.pose==='run')strides++;
    };
    for(const [x,y] of path.slice(1)){
      const a=at,n=Math.ceil(Math.hypot(x-at.x,y-at.y)/1.5);
      for(let i=1;i<=n;i++){
        const next={x:a.x+(x-a.x)*i/n,y:a.y+(y-a.y)*i/n};
        step(s,next,at,false,reduced);at=next;
        check();
      }
    }
    for(let i=0;i<90;i++)step(s,at,at);
    assert.ok(reduced?strides===0:strides>60);
    assert.ok(bird(s).x>310&&bird(s).x<384);
    assert.equal(s.turns,start.turns);
    assert.deepEqual(s.itemLoc,start.itemLoc);
    assert.equal(s.score,start.score);
    const restored=(await restore(game.serialize())).state;
    assert.deepEqual(bird(restored).drawAt,bird(s).drawAt);
  }
});
test('回身靠近走鹃不会把它赶走，点中奔跑中的鸟能停住热区',async()=>{
  const {s}=await arrive(),feet=bird(s).drawAt;
  const at={x:220,y:162};
  step(s,at,{x:222,y:162});
  assert.deepEqual(bird(s).drawAt,feet);
  step(s,at,{x:218,y:162});
  for(let i=0;i<8;i++)step(s,at,at);
  assert.ok(shoreRunner(s));
  const seen=bird(s).drawAt;
  for(let i=0;i<60;i++)step(s,at,{x:222,y:162},true);
  assert.deepEqual(bird(s).drawAt,seen);
  assert.equal(bird(s).visualOptions.pose,'idle');
});

test('从风车下分开过水：岸上从东北弯道重逢，每帧的书或夹页与存档中的喙同侧',async()=>{
  for(const [id,noun] of [['paperback','book'],['slip','bookmark']]){
    const game=await atTower(),s=game.state;
    s.take('splinter');s.take(id);
    await game.processInput('give '+noun+' to roadrunner');
    const owner=s.itemAt(id);
    assert.equal(owner,'roadrunner_beak');
    for(const cmd of ['run se','run se','run e','s','se','run ne'])
      await game.processInput(cmd);
    assert.equal(s.room,'under_windmill');
    assert.equal(bird(s).visualOptions.beakItem,id);
    for(const cmd of ['u','take binoculars','d','take all','u','s']){
      await game.processInput(cmd);
      assert.equal(bird(s),undefined,cmd);
      assert.equal(s.itemAt(id),owner);
    }
    const before=s.serialize();
    assert.equal(before.room,'edge_reservoir');
    await game.processInput('d');
    const hero=scene.sourceArrivals.edge_reservoir,objects=getHotspots(s);
    const {turns,score}=s,locations={...s.itemLoc};
    const motion=shoreReunion(before,s,scene,hero,objects);
    assert.ok(motion.afterLanding);
    const start=motion.path[0],end=motion.path.at(-1);
    assert.ok(start[0]>360&&start[1]<125);
    const director=createNarrativeDirector();
    const steps={...before,visual:{player:{x:234,y:202,face:'down'},hotspots:[]}};
    const bank={...s.serialize(),visual:{player:hero,hotspots:getHotspots(s)}};
    assert.deepEqual(director.onCommand(steps,bank,'d',motion),['ranch_stairs','companion_follow']);
    let waitingFrames=0,runFrames=0,lastFoot;
    for(let tick=0;tick<240&&director.getState().busy;tick++){
      const frame=director.getState(),actors=frame.groundActors.filter(o=>o.kind==='companion_bird');
      if(frame.sceneRoom==='edge_reservoir')assert.equal(actors.length,0);
      else{
        assert.equal(actors.length,1);assert.ok(frame.hiddenKinds.includes('companion_bird'));
        const actor=actors[0],foot=[actor.x,actor.y];
        assert.equal(actor.visualOptions.beakItem,id);
        if(frame.currentEvent==='ranch_stairs'){
          assert.deepEqual(foot,start);waitingFrames++;
        }else{
          assert.equal(frame.currentEvent,'companion_follow');runFrames++;
        }
        if(lastFoot)assert.ok(Math.hypot(foot[0]-lastFoot[0],foot[1]-lastFoot[1])<8);
        lastFoot=foot;
      }
      director.update(1/30);
    }
    assert.equal(director.getState().busy,false);
    assert.ok(waitingFrames>2&&runFrames>20);assert.deepEqual(lastFoot,end);
    const {duration}=sampleRoadrunnerBeat('follow',0,motion);
    for(let t=0;t<duration;t+=1/30){
      const {bird:frame}=sampleRoadrunnerBeat('follow',t,motion);
      assert.ok(!isBlocked(scene,frame.x,frame.y));
      assert.ok(Math.hypot(frame.x-hero.x,frame.y-hero.y)>=43);
      assert.equal(frame.facing,'left');assert.equal(frame.beakItem,id);
    }
    const {bird:skipped}=sampleRoadrunnerBeat('follow',0,{...motion,reducedMotion:true});
    const saved=bird((await restore(game.serialize())).state);
    assert.deepEqual([skipped.x,skipped.y],end);
    assert.deepEqual(saved.drawAt,end);
    assert.equal(saved.visualOptions.facing,skipped.facing);
    assert.equal(saved.visualOptions.beakItem,id);
    assert.equal(s.turns,turns);assert.equal(s.score,score);
    assert.deepEqual(s.itemLoc,locations);
    assert.equal(shoreReunion(s.serialize(),s,scene,hero,objects),null);
    // A possession on the usual footprint moves the bird up the same
    // approach, never closer to the swimmer or onto another passage.
    const occupied=[...objects,{itemId:'spade',x:end[0],y:end[1]}];
    const alternate=shoreReunion(before,s,scene,hero,occupied).path.at(-1);
    assert.ok(Math.hypot(alternate[0]-end[0],alternate[1]-end[1])>=19);
  }
});

test('在南岸等候的鸟保留原脚印，单独上下池边台阶不重播从风车赶来',async()=>{
  const {game,s}=await arrive(),feet=bird(s).drawAt;
  await game.processInput('u');
  assert.equal(s.room,'edge_reservoir');
  const before=s.serialize();
  await game.processInput('d');
  assert.equal(shoreReunion(before,s,scene,scene.sourceArrivals.edge_reservoir,getHotspots(s)),null);
  assert.deepEqual(bird(s).drawAt,feet);
});
