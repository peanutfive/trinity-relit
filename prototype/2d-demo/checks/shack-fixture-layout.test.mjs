import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {fixtureHotspots} from '../shack-fixture-layout.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {findPath,isBlocked,isSegmentWalkable,nearestWalkable} from '../world.js';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';

const scene=SCENES.shack;

test('支架与箱底挡脚，原地存档能脱离底座，两侧入口、前后过道和原有物件均可达',async()=>{
  for(const p of [[195,204],[239,205],[281,201],[313,204]])assert.ok(isBlocked(scene,...p));
  for(const [x,y] of [[185,200],[251,202],[261,203],[325,204],scene.spawn,scene.looseAnchor])
    assert.ok(!isBlocked(scene,x,y));
  for(const y of [178,228])assert.ok(isSegmentWalkable(scene,[174,y],[337,y]));
  assert.ok(!isSegmentWalkable(scene,[174,202],[337,202]));
  const legacy=nearestWalkable(scene,[232,198]);
  assert.ok(legacy&&!isBlocked(scene,legacy.x,legacy.y));

  const engine=createPrologueSession();
  await engine.transitionChapter({to:'islet',roomCandidates:['islet']});
  engine.state.setFlag('river_ferry_crossed');setShadowSymbol(engine.state,7);
  await engine.processInput('enter door');
  assert.equal(engine.state.room,'shack');
  const placements=getHotspots(engine.state);
  assert.deepEqual(placements.filter(o=>o.kind==='shack_fixture').map(o=>o.id),fixtureHotspots().map(o=>o.id));
  const origins=[...Object.values(scene.sourceArrivals),legacy,scene.spawn];
  for(const target of placements){
    for(const point of [[target.x,target.y],...(target.sideApproaches||[])]){
      assert.ok(!isBlocked(scene,...point),target.id);
      for(const from of origins){
        const path=findPath(scene,from,point);
        assert.deepEqual(path.at(-1),point,target.id);
        assert.ok(path.slice(1).every((p,i)=>isSegmentWalkable(scene,path[i],p)),target.id);
      }
    }
  }

  // Use a point in the physical outline, separate from the walking target.
  // A stationary traveller can select each object without cycling the HUD.
  const hits=[
    ['sphere',[218,174],'right'],['enclosure',[297,186],'left'],['cables',[262,202],'down'],
    ['bulb',[240,61],'up'],['chain',[251,87],'up'],['rope',[120,152],'right'],
    ['hardware',[150,151],'left'],['paperback',[355,142],'right'],
    ['white-door',[437,137],'up'],['passage:w',[44,136],'left'],
  ];
  for(const [suffix,[x,y],face] of hits){
    const id='shack:'+suffix,target=placements.find(o=>o.id===id);
    for(const padding of [0,5])assert.equal(pointerTarget(placements,{x,y},{padding})?.id,id);
    assert.equal(nearbyTarget(placements,{x:target.x,y:target.y,face})?.id,id);
  }
  for(const pt of [[190,174],[262,184],[267,215],[321,191],[202,225]]){
    assert.equal(pointerTarget(placements,{x:pt[0],y:pt[1]})?.id,undefined);
  }
  assert.deepEqual(fixtureHotspots().map(o=>[o.kind,o.baked,o.actions.map(a=>a.command)]),[
    ['shack_fixture',true,['examine sphere']],['shack_fixture',true,['examine box']],
    ['shack_fixture',true,['examine cables']],
  ]);
});
