import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';

const hill='southern_foothills',ridge='ranch_foothills',flat='highway_eastern_desert',yard='se_yard';

test('岔路在敞开的铁门内放下人物，院里可继续去平台或出门到牧场东南角',()=>{
  const state=new GameState();state.chapter='ranch';state.room=yard;
  const scene=SCENES[yard],exits=sceneExits(yard,state);
  const spot=roomArrival(scene,{fromRoom:hill,direction:'nw',exits});
  assert.deepEqual([spot.x,spot.y,spot.entrance,spot.matched],[298,169,'se',false]);
  assert.ok(exits.every(e=>e.target!==hill && exitDistance(e,spot)>e.radius+7));
  assert.ok(spot.x+scene.footprint.rx<Math.min(...scene.occluders.flatMap(o=>o.points.map(([x])=>x))));
  for(const door of ['se','out'])assert.equal(RANCH_STORY_ROOMS[yard].exits(state)[door],'se_ranch');
  for(const path of [
    [[298,169],[319,169],[345,179],[362,188],[375,200]],
    [[298,169],[239,135],[185,91],[181,64],[181,16]],
  ])for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
  assert.ok(isBlocked(scene,329,199)); // Gate leaf.
  assert.ok(isBlocked(scene,283,236)); // Front wall.
});

test('山麓西北分岔由两种来向开放，走到公路东侧荒地时仍落在可返回的东南肩口',()=>{
  for(const from of [ridge,flat]){
    const state=new GameState();state.chapter='desert';state.room=from;
    // The ridge remembers its southern approaches before offering this passage.
    if(from===ridge){
      state.room='sw_ranch';state.chapter='ranch';
      RANCH_STORY_ROOMS.sw_ranch.exits(state).se.act(state);
      state.room=hill;state.chapter='desert';
      DESERT_ROOMS[hill].exits(state).n.act(state,undefined,ridge);
      state.room=ridge;
      DESERT_ROOMS[ridge].exits(state).s.act(state,undefined,hill);
    }else DESERT_ROOMS[flat].exits(state).se.act(state,undefined,hill);
    state.room=hill;
    const fork=sceneExits(hill,state).find(e=>e.dir==='nw');
    assert.deepEqual(new Set(fork.possibleTargets),new Set([flat,yard]));
    assert.deepEqual([fork.x,fork.y],[74,161]);assert.ok(!sceneBoundaries(hill,state).some(e=>e.dir==='nw'));
    DESERT_ROOMS[hill].exits(state).nw.act(state,undefined,flat);state.room=flat;
    const exits=sceneExits(flat,state),landing=roomArrival(SCENES[flat],{fromRoom:hill,direction:'nw',exits});
    assert.deepEqual([landing.x,landing.y,landing.entrance,landing.matched],[367,239,'se',true]);
    assert.equal(exits.find(e=>e.dir==='se').target,hill);
    assert.ok(exits.every(e=>exitDistance(e,landing)>e.radius+7));
    assert.ok(isSegmentWalkable(SCENES[flat],landing,SCENES[flat].exitAnchors.se));
    assert.deepEqual(findPath(SCENES[flat],landing,SCENES[flat].spawn).at(-1),SCENES[flat].spawn);
  }
});
