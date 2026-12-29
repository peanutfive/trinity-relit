import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {stepShoreRunner,shoreRunner} from '../shore-runner.js';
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
