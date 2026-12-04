import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../scene-manifest.js';
import { roomArrival } from '../arrivals.js';
import { exitDistance, findPath, isBlocked } from '../world.js';
import { nearbyTarget, pointerTarget } from '../interaction-targets.js';
import { resolveInteraction } from '../interaction-intent.js';
import { towerClimb, towerClimbFrame } from '../shack-ladder-motion.js';
import { createPrologueSession } from '../engine-adapter.js';
import { getHotspots } from '../interaction-catalog.js';

const passages=[
  ['shack','w','tower_platform','e'],
  ['tower_platform','d','tower_landing','u'],
  ['tower_landing','d','base_of_tower','u'],
  ['base_of_tower','se','shallow_crater','nw'],
  ['base_of_tower','w','west_of_tower','e'],
  ['west_of_tower','n','nw_of_tower','s'],
  ['nw_of_tower','se','base_of_tower','nw'],
  ['nw_of_tower','nw','tower_nw_road','se'],
  ['tower_nw_road','nw','tower_outer_road','se'],
];

test('西侧地标可从路上站定观察，点中远景和在出口行走不会互相抢输入',()=>{
  for(const [id,marks] of Object.entries({
    west_of_tower:{tower:[439,66],mountains:[54,65],trail:[177,231],framework:[118,87],barrel:[140,110]},
    nw_of_tower:{tower:[385,66],mountains:[316,69],trail:[150,194],road:[140,146]},
    tower_nw_road:{tower:[370,79],mountains:[433,83],road:[174,167],lines:[237,128]},
    tower_outer_road:{shelters:[46,86],mountains:[407,83],lines:[273,133],road:[187,153],jeep:[342,137]},
  })){
    const scene=SCENES[id];
    for(const [noun,[x,y]] of Object.entries(marks)){
      const mark=scene.objects.find(object=>object.id===id+':'+noun);
      assert.ok(mark,id+' '+noun);
      assert.ok(!isBlocked(scene,mark.x,mark.y) && findPath(scene,scene.spawn,mark).length,mark.id);
      assert.equal(nearbyTarget(scene.objects,{x:mark.x,y:mark.y,face:'up'})?.id,mark.id);
      assert.equal(resolveInteraction({room:id},mark,{heldItem:'ruby'}),'examine '+noun);
      assert.equal(pointerTarget(scene.objects,{x,y})?.id,mark.id);
    }
    for(const exit of scene.exits)assert.ok(!pointerTarget(scene.objects,exit),id+' '+exit.dir);
  }
});

test('车身和车门各有站脚处，开门后仍能在实物上点中门板',async()=>{
  const engine=createPrologueSession();
  await engine.activateChapter('desert');
  const s=engine.state;
  s.chapter='desert';s.room='tower_outer_road';
  const scene=SCENES[s.room];
  for(const open of [false,true]){
    const objects=getHotspots(s),door=objects.find(o=>o.kind==='jeep_door');
    assert.equal(pointerTarget(objects,{x:342,y:137})?.kind,'parked_jeep');
    assert.equal(pointerTarget(objects,open?{x:380,y:144}:{x:374,y:135})?.id,door.id);
    assert.equal(nearbyTarget(objects,{x:door.x,y:door.y,face:'up'})?.id,door.id);
    assert.ok(findPath(scene,scene.spawn,door).length);
    assert.equal(resolveInteraction(s,door),'examine door');
    assert.equal(resolveInteraction(s,door,{observed:new Set([door.id])}),open?'close door':'open door');
    await engine.processInput(open?'close door':'open door');
  }
});

test('两段梯子上下共用同一组梯级，经过中点时双脚仍在对应实景',()=>{
  for(const [upper,lower] of [['tower_platform','tower_landing'],['tower_landing','base_of_tower']]){
    const pose=room=>({room,visual:{player:{x:SCENES[room].spawn.x,y:SCENES[room].spawn.y,face:'up'}}});
    const down=towerClimb(pose(upper),pose(lower)),up=towerClimb(pose(lower),pose(upper));
    const start=towerClimbFrame(down,0),end=towerClimbFrame(down,down.duration);
    assert.equal(start.room,upper);
    assert.equal(end.room,lower);
    assert.equal(towerClimbFrame(up,up.duration).room,upper);
    const halfway=towerClimbFrame(down,down.duration/2),back=towerClimbFrame(up,up.duration/2);
    assert.equal(halfway.room,upper);
    assert.equal(halfway.actor.visualOptions.onRungs,true);
    assert.equal(halfway.actor.x,back.actor.x);
    assert.equal(halfway.actor.y,back.actor.y);
    assert.ok(Number.isFinite(halfway.actor.x) && Number.isFinite(halfway.actor.y));
  }
});

test('按画面取样，塔西岔路、塔西北公路和塔脚两条西行支路容得下双脚',()=>{
  const samples={
    base_of_tower:{road:[[24,132],[27,187],[357,232]],off:[[303,139]]},
    west_of_tower:{road:[[432,158],[340,169],[223,187],[175,257]],off:[[140,116],[340,195]]},
    nw_of_tower:{road:[[165,208],[182,143],[422,213]],off:[[331,112],[95,196]]},
    tower_outer_road:{road:[[396,242],[248,172],[146,138],[97,111],[38,177]],off:[[341,125],[448,149],[108,205]]},
  };
  for(const [id,{road,off}] of Object.entries(samples)){
    const scene=SCENES[id];
    for(const [x,y] of road)assert.equal(isBlocked(scene,x,y),false,id+' 路面 '+[x,y]);
    for(const [x,y] of off)assert.ok(isBlocked(scene,x,y),id+' 荒地 '+[x,y]);
  }
});

test('从棚屋到浅坑及塔西环路均落在来路内侧，可走回且不会误触相邻出口',()=>{
  for(const [a,dir,b,back] of passages){
    for(const [source,direction,target,reverse] of [[a,dir,b,back],[b,back,a,dir]]){
      const scene=SCENES[target];
      const exit=SCENES[source].exits.find(item=>item.dir===direction);
      assert.equal(exit.target,target);
      assert.ok(findPath(SCENES[source],SCENES[source].spawn,exit).length,source+' '+direction);
      const arrival=roomArrival(scene,{fromRoom:source,direction,exits:scene.exits});
      assert.equal(arrival.entrance,reverse);
      assert.ok(arrival.matched);
      for(const sensor of scene.exits)assert.ok(exitDistance(sensor,arrival)>sensor.radius+7,target+' '+sensor.dir);
      assert.ok(!isBlocked(scene,arrival.x,arrival.y) && findPath(scene,arrival,scene.spawn).length,source+' → '+target);
    }
  }
});

test('梯子与门洞都能通过实物点中，棚屋东门与通往平台的西口各自响应',()=>{
  for(const room of ['shack','tower_platform','tower_landing','base_of_tower']){
    const scene=SCENES[room];
    for(const object of scene.objects.filter(o=>o.kind==='passage'||o.kind==='shack_door')){
      const points=object.pointerShape.points;
      const middle={x:points.reduce((n,p)=>n+p[0],0)/points.length,y:points.reduce((n,p)=>n+p[1],0)/points.length};
      assert.equal(pointerTarget(scene.objects,middle)?.id,object.id);
      assert.equal(resolveInteraction({room},object,{heldItem:'spade'}),object.actions[0].command);
      assert.ok(findPath(scene,scene.spawn,object).length,object.id);
    }
  }
  assert.deepEqual(SCENES.shack.exits.map(exit=>exit.dir),['w']);
});
