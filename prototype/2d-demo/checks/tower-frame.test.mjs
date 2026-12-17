import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {landingChoices} from '../tower-landing.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isSegmentWalkable} from '../world.js';
import {towerFootSlope} from '../shack-route-layout.js';

test('西北和西侧回程沿路按 D 均可走回塔下，岔口中央不自动选路',()=>{
  const scene=SCENES.base_of_tower;
  for(const from of ['nw_of_tower','west_of_tower']){
    let {x,y}=scene.sourceArrivals[from];
    while(x<97){
      const next=[x+1,y+towerFootSlope(x,y,1)];
      assert.ok(isSegmentWalkable(scene,[x,y],next),from+' '+next);
      [x,y]=next;
    }
    assert.ok(y>=155&&y<=167);
  }
  assert.equal(towerFootSlope(81,162,-1),0);
});

async function arrive(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.turns=211;e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  for(const cmd of ['enter door','wait','wait','wait','wait','wait','w','d','examine ropes','d'])await act(cmd);
  assert.equal(e.state.room,'base_of_tower');assert.equal(e.state.turns,221);
  return {e,act};
}

test('塔架侧面和悬绳可单独接近，梯级和箱子的点击范围仍独立',async()=>{
  const {e}=await arrive(),s=e.state,objects=getHotspots(s),scene=SCENES.base_of_tower;
  for(const [x,y,face,cmd] of [[88,78,'up','examine tower'],[55,92,'up','examine ropes'],
    [119,100,'up','u'],[175,168,'up','examine box']]){
    const target=pointerTarget(objects,{x,y});
    assert.equal(pointerTarget(objects,{x,y},{padding:10}),target);
    const near=nearbyTarget(objects,{x:target.x,y:target.y,face});
    assert.equal(keyboardInteraction(s,near).command,cmd);
    for(const from of Object.values(scene.sourceArrivals)){
      const path=findPath(scene,from,target);
      assert.deepEqual(path.at(-1),[target.x,target.y]);
      for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
    }
  }
  assert.equal(landingChoices(s,'examine tower').length,3);
});

test('塔下仰望和伸手会过一拍，找不到平台和钢梁不耗时，也不增加塔上暴露',async()=>{
  const {e,act}=await arrive(),s=e.state;
  const inventory=s.inventoryList().map(i=>i.id);
  assert.equal(s.cnt('tower_exposure'),3);
  for(const [cmd,pattern] of [['look up',/steel tower/],['examine tower',/tapered frame/],
    ['look around',/cloudy sky/],['examine rope',/sway/],['listen to rope',/silent/],
    ['pull rope',/out of your reach/],['look under ladder',/bottom of the ladder/],
    ['look east',/desert that way/],['look southwest',/desert that way/]]){
    const before=s.turns;assert.match(await act(cmd),pattern);
    assert.equal(s.turns,before+1);assert.equal(s.cnt('tower_exposure'),3);
    assert.deepEqual(s.inventoryList().map(i=>i.id),inventory);
  }
  const turn=s.turns;
  for(const cmd of ['examine platform','examine girders','examine sky','examine steel']){
    assert.match(await act(cmd),/can't see/);assert.equal(s.turns,turn);
  }
  await e.deserialize(e.serialize());assert.equal(e.state.turns,turn);
  assert.equal(e.state.room,'base_of_tower');assert.equal(e.state.cnt('tower_exposure'),3);
});
