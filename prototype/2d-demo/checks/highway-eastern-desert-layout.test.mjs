import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance,findPath,isBlocked} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';

const flat='highway_eastern_desert',south='south_of_tower',road='tower_south_highway',fork='tower_far_south_highway';
const incoming=[
  [south,'se','nw'],[road,'ne','sw'],[road,'e','w'],[road,'se','nw'],[fork,'ne','sw'],
];

function verifyFooting(from,direction,to,back,exits){
  const scene=SCENES[to],arrival=roomArrival(scene,{fromRoom:from,direction,exits});
  assert.equal(arrival.entrance,back);assert.ok(arrival.matched);
  const exit=exits.find(e=>e.dir===back);
  assert.ok(exitDistance(exit,arrival)<60);
  assert.ok(exits.every(e=>exitDistance(e,arrival)>e.radius+7));
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
  assert.deepEqual(findPath(scene,arrival,exit).at(-1),[exit.x,exit.y]);
}

test('公路五个入口各有对应落地处，向西折返时沿实际来路回到公路或岔口',()=>{
  for(const [origin,dir,reverse] of incoming){
    const state=new GameState();state.chapter='desert';state.room=origin;
    DESERT_ROOMS[origin].exits(state)[dir].act(state);state.room=flat;
    const exits=sceneExits(flat,state);
    verifyFooting(origin,dir,flat,reverse,exits);
    for(const exit of exits.filter(e=>['sw','w','nw'].includes(e.dir))){
      for(const target of exit.possibleTargets||[exit.target]){
        const counterpart=incoming.find(([source,,back])=>source===target && back===exit.dir);
        assert.ok(counterpart);
        verifyFooting(flat,exit.dir,target,counterpart[1],SCENES[target].exits);
      }
    }
  }
});

test('西北塔影及东山可点选及在地面观察，前景灌草根部阻挡脚步，两侧可绕行',()=>{
  const scene=SCENES[flat];
  for(const [id,x,y] of [['tower',79,100],['mountains',437,98]]){
    const target=pointerTarget(scene.objects,{x,y});
    assert.equal(target?.id,flat+':'+id);
    assert.equal(nearbyTarget(scene.objects,{...target,face:'up'})?.id,target.id);
    assert.deepEqual(findPath(scene,scene.spawn,target).at(-1),[target.x,target.y]);
  }
  for(const p of [[53,207],[411,223],[247,101]])assert.ok(isBlocked(scene,...p));
  for(const p of [[84,219],[79,192],[382,236],[438,203],...Object.values(scene.exitAnchors)]){
    assert.deepEqual(findPath(scene,scene.spawn,p).at(-1),p);
  }
});
