import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';

const flat='highway_western_desert';
const opposite={n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e',nw:'se'};
const approaches={
  south_of_tower:['sw'],tower_south_highway:['sw','w','nw'],
  tower_crossroads_highway:['n','ne','e'],sw_of_tower:['s','se'],
  tower_southwest_road:['e','se','s'],tower_desert_crossroads:['e'],
};

function checkLanding(from,dir,to,exits){
  const scene=SCENES[to],back=exits.find(e=>e.dir===opposite[dir]);
  assert.ok(back?.target===from||back?.possibleTargets?.includes(from),from+' '+dir);
  const arrival=roomArrival(scene,{fromRoom:from,direction:dir,exits});
  assert.ok(arrival.matched);
  assert.equal(arrival.entrance,back.dir);
  // The proximity label seen at arrival must be the way back, including on touch.
  assert.ok(exitDistance(back,arrival)<55);
  assert.ok(exits.filter(exit=>exit!==back).every(exit=>exitDistance(exit,arrival)>exitDistance(back,arrival)));
  assert.ok(exits.every(e=>exitDistance(e,arrival)>e.radius+7));
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
  assert.ok(isSegmentWalkable(scene,arrival,back));
  assert.ok(approachingExit(back,arrival,back),from+' '+dir+' → '+to+' '+back.dir);
  assert.equal(approachingExit(back,back,arrival),false);
  assert.ok(!pointerTarget(scene.objects,back,{padding:5}),to+' '+back.dir+' 的路肩可直接点地');
}

test('十三个来向及八方向每一处可能落点均从刚经过的路肩入场，可在原地折返',()=>{
  const testedReturns=new Set();
  for(const [origin,dirs] of Object.entries(approaches)){
    for(const dir of dirs){
      const state=new GameState();state.chapter='desert';state.room=origin;
      DESERT_ROOMS[origin].exits(state)[dir].act(state);
      state.room=flat;
      const exits=sceneExits(flat,state);
      checkLanding(origin,dir,flat,exits);
      for(const exit of exits){
        for(const to of exit.possibleTargets||[exit.target]){
          const key=exit.dir+'/'+to;
          if(testedReturns.has(key))continue;
          testedReturns.add(key);
          checkLanding(flat,exit.dir,to,SCENES[to].exits);
        }
      }
    }
  }
});

test('荒地可观察东北远塔和东山，两条新砾石路绕过前景的石块与草簇',()=>{
  const scene=SCENES[flat];
  for(const [id,x,y] of [['tower',354,97],['mountains',423,98]]){
    const target=pointerTarget(scene.objects,{x,y});
    assert.equal(target?.id,flat+':'+id);
    assert.equal(nearbyTarget(scene.objects,{x:target.x,y:target.y,face:'up'})?.id,target.id);
    assert.deepEqual(findPath(scene,scene.spawn,target).at(-1),[target.x,target.y]);
    assert.ok(scene.exits.every(e=>exitDistance(e,target)>e.radius));
  }
  for(const point of [[31,239],[426,218],[218,95]])assert.ok(isBlocked(scene,...point));
  const flank=SCENES.sw_of_tower;
  for(const route of [
    [[222,184],[202,214],[174,236],[168,255],[168,274]],
    [[251,195],[274,201],[298,204],[312,212],[331,220],[350,226]],
  ]){
    let previous=flank.spawn;
    for(const point of route){
      assert.deepEqual(findPath(flank,previous,point).at(-1),point);
      previous=point;
    }
  }
  for(const point of [[235,261],[290,236],[339,201],[385,220]])assert.ok(isBlocked(flank,...point));
});
