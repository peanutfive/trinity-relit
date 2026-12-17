import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {SCENES} from '../scene-manifest.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {isBlocked,findPath,isSegmentWalkable} from '../world.js';
import {parseShackRope,ropeChoices} from '../shack-rope.js';
import {ropeMotion} from '../shack-rope-art.js';

async function enter(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  await act('enter door');
  return {e,act};
}

test('两种地面物件分别命中，脚下不可穿过。西门、灯链、书本之间可通行',async()=>{
  const {e}=await enter(),s=e.state,objects=getHotspots(s),scene=SCENES.shack;
  for(const [x,y,stand,face,input] of [[120,152,87,'right','examine rope'],[150,151,179,'left','examine hardware']]){
    assert.ok(isBlocked(scene,x,y));
    const object=pointerTarget(objects,{x,y},10);
    assert.ok(x===120?object.x+object.radius<=96:object.x-object.radius>=169);
    assert.equal(nearbyTarget(objects,{x:stand,y:169,face}),object);
    assert.equal(resolveInteraction(s,object),input);
    assert.equal(ropeChoices(s,input).length,2);
    assert.equal(isBlocked(scene,stand,169),false);
    for(const [a,b] of [[57,172],[214,156],[276,156],[326,156],[392,181]]){
      const path=findPath(scene,{x:a,y:b},{x:stand,y:169});
      assert.ok(path.length,input+' '+a);
      assert.deepEqual(path.at(-1),[stand,169]);
      assert.ok(path.every(([px,py])=>!isBlocked(scene,px,py)));
      for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
    }
  }
});

test('绳团和滑轮纠缠，尝试取走只消耗一拍，不加分、不增加背包物品，出屋及恢复后仍在原处',async()=>{
  const {e,act}=await enter(),score=e.state.score,items=e.state.inventoryList().map(i=>i.id);
  const spots=()=>getHotspots(e.state).filter(o=>o.kind==='shack_tangle');
  const original=spots();assert.equal(original.length,2);
  for(const [cmd,expected] of [
    ['查看绳团',/hopeless tangle/],['pull rope',/sort out the rope/],['look under rope',/under the rope/],
    ['examine pulleys',/hardware is all tangled/],['take hardware',/sort out the hardware/],
    ['look under hardware',/under the hardware/],['拿滑轮',/sort out the hardware/],['untie rope',/can't untie/]
  ]){
    const turn=e.state.turns;
    assert.match(await act(cmd),expected);
    assert.equal(e.state.turns,turn+1);assert.equal(e.state.score,score);
    assert.deepEqual(e.state.inventoryList().map(i=>i.id),items);
    assert.deepEqual(spots(),original);
  }
  const save=e.serialize();await act('w');
  assert.equal(parseShackRope(e.state,'take rope'),null);assert.deepEqual(spots(),[]);
  await act('e');assert.deepEqual(spots(),original);
  await e.deserialize(save);assert.deepEqual(spots(),original);
  assert.equal(ropeMotion(e.state,'pull rope',10).metal,false);
  assert.equal(ropeMotion(e.state,'take hardware',10).metal,true);
  assert.equal(ropeMotion(e.state,'look under rope',10),null);
});
