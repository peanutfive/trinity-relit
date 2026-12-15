import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {findPath,pointInPolygon} from '../world.js';
import {SCENES} from '../scene-manifest.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {yardLensMotion,yardViewHotspots} from '../ranch-yard-layout.js';
import {drawSoutheastScrub} from '../southeast-ranch-art.js';
import {drawSoutheastGate,southeastGateFraction,southeastGateSwing} from '../southeast-gate-art.js';

const poses={house:[96,49,3],wall:[81,119,4],gate:[182,89,15],path:[311,128,14]};
function snapshot(s){return {...s.serialize(),visual:{player:{x:230,y:123},effects:true}};}
function canvas(){
  const calls=[];
  return {calls,ctx:new Proxy({globalAlpha:1},{get:(target,key)=>key in target?target[key]:(...args)=>calls.push([key,...args])})};
}
test('沿真路靠近四处实物可分别观察，重复举镜保留焦距，门口与路心仍可点击地面',()=>{
  const s=new GameState();s.chapter='ranch';s.room='se_ranch';s.take('binoculars');
  const scene=SCENES[s.room],arrival=scene.sourceArrivals.south_reservoir;
  for(const held of [null,'binoculars']){
    const spots=yardViewHotspots(s,held);
    for(const [name,[x,y,focus]] of Object.entries(poses)){
      const o=pointerTarget(spots,{x,y});
      assert.equal(o.id,'se_ranch:'+name);assert.equal(nearbyTarget(spots,o).id,o.id);
      assert.ok(findPath(scene,arrival,o)?.length);
      const command=o.actions[0].command;
      assert.equal(command,held?'look at '+name+' through binoculars':'examine '+name);
      const before=snapshot(s),after={...before,turns:1,counters:{binoculars_shore_target:focus}};
      const m=yardLensMotion(before,after,command);
      if(!held){assert.equal(m,null);continue;}
      assert.equal(m.still,false);assert.equal(m.plateURL,scene.background.image);
      assert.ok(yardLensMotion({...before,counters:after.counters},after,command).still);
      const [cx,cy]=m.focusAt,z=m.zoom-.4;
      assert.ok(cx-146/z>=0&&cx+146/z<=480&&cy-94/z>=0&&cy+88/z<=288);
    }
    for(const [x,y] of [[207,89],[330,139],[427,56]])assert.equal(pointerTarget(spots,{x,y}),undefined);
  }
});
test('右上角水面与池壁均被实地土坡覆盖，门柱、北路、东路未被图层遮盖',()=>{
  const {ctx,calls}=canvas(),plate={naturalWidth:1280,naturalHeight:768};
  drawSoutheastScrub(ctx,()=>plate);
  const clip=calls.slice(calls.findLastIndex(c=>c[0]==='beginPath')).filter(([k])=>k==='moveTo'||k==='lineTo').map(c=>c.slice(1));
  for(const p of [[357,0],[479,0],[324,100],[479,113],[396,72]])assert.ok(pointInPolygon(...p,clip));
  for(const p of [[275,30],[208,89],[425,131],[330,137]])assert.ok(!pointInPolygon(...p,clip));
  const fallback=canvas();drawSoutheastScrub(fallback.ctx,url=>url.includes('se_ranch')?plate:null);
  assert.ok(fallback.calls.some(([k])=>k==='drawImage'));
});
test('院里和院外的铁门绕门柱转动，静态存档与镜头直接使用开关状态',()=>{
  for(const [room,openPoint,closedPoint] of [['se_ranch',[182,89],[206,88]],['se_yard',[326,181],[366,191]]]){
    const s=new GameState();s.chapter='ranch';s.room=room;s.wear('binoculars');
    const before=snapshot(s);
    const open=yardViewHotspots(s);assert.equal(pointerTarget(open,{x:openPoint[0],y:openPoint[1]}).id,room+':gate');
    s.setFlag('se_yard_iron_gate_closed');
    const closed=snapshot(s),shutSpots=yardViewHotspots(s);
    assert.equal(pointerTarget(shutSpots,{x:closedPoint[0],y:closedPoint[1]}).id,room+':gate');
    assert.equal(pointerTarget(shutSpots,{x:openPoint[0],y:openPoint[1]}),undefined);
    const motion=yardLensMotion(closed,{...closed,turns:closed.turns+1,counters:{binoculars_shore_target:15}},'look at gate through binoculars');
    assert.deepEqual(motion.focusAt,closedPoint);assert.equal(motion.gateClosed,true);
    const beat=southeastGateSwing(before,closed,2);
    assert.equal(southeastGateFraction(closed,room,beat,2),0);
    assert.ok(Math.abs(southeastGateFraction(closed,room,beat,2.225)-.5)<1e-6);
    assert.equal(southeastGateFraction(closed,room,beat,2.46),1);
    assert.equal(southeastGateFraction(closed,room,null,2),1);
    assert.equal(southeastGateSwing(closed,closed,2),null);
    const drawn=canvas();
    drawSoutheastGate(drawn.ctx,room,0,()=>({}));assert.equal(drawn.calls.length,0);
    drawSoutheastGate(drawn.ctx,room,1,()=>({naturalWidth:480,naturalHeight:288}));
    const keys=drawn.calls.map(c=>c[0]);assert.ok(keys.indexOf('drawImage')<keys.indexOf('stroke'));
    const foreground=canvas();
    drawSoutheastGate(foreground.ctx,room,.5,()=>assert.fail('叠铁栏时不应重涂角色身后的地面'),true);
    assert.ok(foreground.calls.some(c=>c[0]==='stroke'));
    assert.ok(!foreground.calls.some(c=>c[0]==='drawImage'));
  }
});
