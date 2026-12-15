import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
import {yardLensMotion} from '../ranch-yard-layout.js';

const pick=(objects,[x,y])=>pointerTarget(objects,{x,y},{padding:5});
function setup(room){
  const s=new GameState();s.chapter='ranch';s.room=room;s.wear('binoculars');
  return {s,scene:SCENES[room],bare:getHotspots(s),optics:getHotspots(s,{heldItem:'binoculars'})};
}
function probe(context,point,target,focus){
  const {s,scene,bare,optics}=context,spot=pick(bare,point);
  assert.equal(keyboardInteraction(s,nearbyTarget(bare,spot)).command,'examine '+target);
  assert.ok(!isBlocked(scene,spot.x,spot.y));
  for(const start of Object.values(scene.sourceArrivals))assert.ok(findPath(scene,start,spot)?.length);
  if(!focus){assert.equal(pick(optics,point),undefined);return;}
  assert.equal(pick(optics,point).id,spot.id);
  const command=keyboardInteraction(s,nearbyTarget(optics,spot),{heldItem:'binoculars'}).command;
  assert.equal(command,'look at '+target+' through binoculars');
  const before={...s.serialize(),visual:{player:{x:spot.x,y:spot.y},effects:true}};
  const after={...before,turns:1,counters:{binoculars_shore_target:focus}};
  const lens=yardLensMotion(before,after,command);
  assert.equal(lens.plateURL,scene.background.image);
  assert.equal(lens.still,false);
  assert.equal(yardLensMotion({...before,counters:after.counters},after,command).still,true);
  return lens.focusAt;
}
test('前院的木台、坡道侧缘和公路可观察，穿过坡中央或主路时仍可走往五处出口',()=>{
  const ctx=setup('front_yard');
  const deck=probe(ctx,[79,102],'deck',6);
  const ramp=probe(ctx,[125,120],'ramp',5);
  assert.ok(Math.hypot(deck[0]-ramp[0],deck[1]-ramp[1])>40);
  probe(ctx,[194,188],'road',9);
  probe(ctx,[258,145],'ground');
  for(const objs of [ctx.bare,ctx.optics]){
    assert.equal(pick(objs,[151,115]).actions[0].command,'w');
    for(const p of [[208,45],[219,186],[278,55],[402,237],[201,253]]){
      assert.equal(pick(objs,p),undefined);
      assert.ok(!isBlocked(ctx.scene,...p));
    }
  }
});
test('东北角和前院分别显示本地水面与混凝土岸沿，使用同一焦距',()=>{
  for(const [room,concrete,water] of [
    ['front_yard',[336,145],[403,125]],['ne_ranch',[322,180],[378,203]],
  ]){
    const ctx=setup(room);
    const a=probe(ctx,concrete,'reservoir',1),b=probe(ctx,water,'water',1);
    assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>50);
  }
});
