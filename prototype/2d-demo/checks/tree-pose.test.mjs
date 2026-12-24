import test from 'node:test';
import assert from 'node:assert/strict';
import {HANGING_UMBRELLA,UMBRELLA_DURATION,umbrellaScene} from '../umbrella-motion.js';
import {sampleCanopyImpact} from '../garden-cinematic.js';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';

const anchors={umbrellaWoman:{x:194,y:159},umbrella:{x:325,y:120},tree:{x:300,y:145}};
const gust=t=>umbrellaScene(t,anchors).umbrella;
const impact=t=>sampleCanopyImpact(t,{x:255,y:157},anchors.umbrella,{x:264,y:210}).umbrella;

test('飞行、挂枝时伞仍撑开，老妇人绕树时逐步收拢，投球和掉落时不会重新张开',()=>{
  assert.equal(gust(6).openness,1);
  assert.equal(gust(7.8).openness,1);
  assert.ok(gust(8.2).openness>0&&gust(8.2).openness<1);
  assert.equal(gust(8.65).openness,0);
  for(const t of [9.55,10.3,11.5,UMBRELLA_DURATION]){
    const {x,y,openness,suspended,rotation}=gust(t);
    assert.deepEqual({x,y,openness,suspended,rotation},impact(0));
  }
  for(let i=0;i<=100;i++)assert.equal(impact(i/100).openness,0);
  assert.equal(impact(1).suspended,0);
  assert.equal(impact(1).y+22,210);
});

test('静态场景、读档和投球前的树伞均使用合拢画帧，柄、伞身和尖端都可点',async t=>{
  const engine=createPrologueSession();
  engine.moveTo(engine.state.room);
  for(const command of ['n','ne','e','wait'])await engine.processInput(command);
  const restored=createPrologueSession();
  await restored.deserialize(engine.serialize());
  const objects=getHotspots(restored.state),treeProp=objects.find(o=>o.id==='lancaster_gate:umbrella-tree');
  assert.ok(treeProp);
  for(const point of [{x:325,y:108},{x:324,y:120},{x:322,y:131}])
    assert.equal(pointerTarget(objects,point),treeProp);

  const previous=globalThis.Image;
  t.after(()=>{if(previous)globalThis.Image=previous;else delete globalThis.Image;});
  globalThis.Image=class {complete=true;naturalWidth=1536;};
  const {renderUmbrellaMotion}=await import('../umbrella-motion-art.js');
  function paint(object,state){
    const stamp={};
    const ctx=new Proxy({
      translate(x,y){stamp.origin=[x,y];},
      rotate(radians){stamp.angle=radians;},
      drawImage(sheet,x,y,w,h){stamp.frame=[x,y,w,h];},
    },{get:(target,key)=>target[key]??(()=>{})});
    assert.equal(renderUmbrellaMotion(ctx,object,state),true);
    return stamp;
  }
  const held=paint(treeProp,restored.state);
  assert.deepEqual(held,{origin:[325,110],angle:HANGING_UMBRELLA.rotation,frame:[552,702,83,316]});
  assert.deepEqual(held,paint(treeProp,engine.state));
  for(const pose of [gust(UMBRELLA_DURATION),impact(0)])
    assert.deepEqual(held,paint({kind:'umbrella',x:pose.x,y:pose.y,visualOptions:{...pose,gripAnchor:true}},{}));
});
