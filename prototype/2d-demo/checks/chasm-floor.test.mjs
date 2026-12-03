import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES,activeSceneLayout} from '../scene-manifest.js';
import {CHASM_BRIDGE_FLOOR} from '../wabe-completion-layout.js';
import {isBlocked,isSegmentWalkable,findPath} from '../world.js';
import {GameState} from '../../js/engine.js';
import {currentPlate} from '../art.js';
import {roomArrival} from '../arrivals.js';

test('深渊的崖边、倒木中线、远端阈值与返程落脚点连成一条路',()=>{
  const base=SCENES.chasms_brink;
  const bridged={...base,walkablePolygons:CHASM_BRIDGE_FLOOR};
  const trunk=[[219,140],[219,128],[223,112],[230,96],[237,82],[244,65],[250,52],[254,44]];
  assert.ok(isBlocked(base,237,82));
  for(const [index,foot] of trunk.entries()){
    assert.ok(!isBlocked(bridged,...foot));
    if(index)assert.ok(isSegmentWalkable(bridged,trunk[index-1],foot));
  }
  assert.ok(isBlocked(bridged,207,82));
  assert.ok(isBlocked(bridged,264,82));
  assert.ok(findPath(bridged,base.spawn,base.exitAnchors.n).length);
  const back=roomArrival(bridged,{fromRoom:'wabe_mesa',direction:'s'});
  assert.ok(Math.hypot(back.x-254,back.y-44)>base.exitRadii.n+8);
  assert.ok(findPath(bridged,[back.x,back.y],base.spawn).length);
});

test('海岛正常抵达的两层棚屋，墙面与楼梯沿各自实景校准',()=>{
  const s=new GameState();
  for(const room of ['scaffold','bottom_scaffold'])
    assert.equal(activeSceneLayout(room,s),SCENES[room]);
  s.setFlag('mesa_scaffold_crossed');
  const upper=activeSceneLayout('scaffold',s), lower=activeSceneLayout('bottom_scaffold',s);
  for(const scene of [upper,lower]){
    assert.equal(currentPlate(scene.background,s).image,scene.image);
    for(const entrance of Object.values(scene.sourceArrivals))
      assert.ok(!isBlocked(scene,entrance.x,entrance.y));
  }
  for(const [x,y] of [[35,133],[445,133],[242,264],[242,81]])
    assert.ok(isBlocked(upper,x,y),'现代上层旧通道应是墙');
  assert.ok(isBlocked(lower,48,89),'已封住的西北开口');
  assert.ok(isBlocked(lower,343,88),'不能走进关闭的南门');
  assert.ok(findPath(upper,upper.exitAnchors.in,upper.exitAnchors.d).length);
  assert.ok(findPath(lower,lower.exitAnchors.u,[340,131]).length);
});
