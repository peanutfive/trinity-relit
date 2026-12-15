import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance,isSegmentWalkable} from '../world.js';

const tower='ne_of_tower',ridge='ranch_foothills',eastHills='tower_eastern_foothills';

function travel(state,dir,to,entrance,feet){
  const from=state.room,route=DESERT_ROOMS[from].exits(state)[dir];
  assert.ok((route.possibleTargets??[route.to]).includes(to));
  route.act?.(state,undefined,to);
  state.room=to;
  const scene=SCENES[to],exits=sceneExits(to,state);
  const arrival=roomArrival(scene,{fromRoom:from,direction:dir,exits});
  assert.deepEqual([arrival.entrance,arrival.x,arrival.y],[entrance,...feet]);
  assert.ok(arrival.matched);
  assert.ok(exits.every(exit=>exitDistance(exit,arrival)>exit.radius+7));
  assert.ok(isSegmentWalkable(scene,arrival,scene.spawn));
  assert.ok(isSegmentWalkable(scene,arrival,scene.exitAnchors[entrance]));
  assert.ok(!sceneBoundaries(to,state).some(edge=>edge.dir===entrance));
}

test('朝南视角的两条东路沿画面左侧平地通行，北麓折返后落在所走路口内侧',()=>{
  const scene=SCENES[tower];
  assert.ok(scene.northAtBottom);
  for(const [out,path,entry,feet] of [
    ['e',[[153,202],[86,202],[44,202],[16,202]],'w',[61,185]],
    ['se',[[157,193],[117,178],[94,168],[77,160]],'nw',[78,165]],
  ]){
    assert.deepEqual(path.at(-1),scene.exitAnchors[out]);
    path.forEach((point,i)=>assert.ok(isSegmentWalkable(scene,path[i-1]??scene.spawn,point)));
    for(const [back,side,landing] of [['w','e',[58,201]],['nw','se',[109,181]]]){
      const state=new GameState();state.chapter='desert';state.room=tower;
      travel(state,out,ridge,entry,feet);
      travel(state,back,tower,side,landing);
    }
  }
});

test('北麓向西北走，抵达东面山麓时在东南平地落脚，抵达塔东北时在东南口落脚',()=>{
  for(const target of [tower,eastHills]){
    const state=new GameState();state.chapter='desert';state.room='shallow_crater';
    travel(state,'ne',ridge,'sw',[111,238]);
    const route=sceneExits(ridge,state).find(e=>e.dir==='nw');
    assert.deepEqual(route.possibleTargets,[eastHills,tower]);
    if(target===tower)travel(state,'nw',tower,'se',[109,181]);
    else{
      travel(state,'nw',eastHills,'s',[335,247]);
      const exits=sceneExits(eastHills,state);
      assert.ok(exits.find(e=>e.dir==='se').locked);
      assert.deepEqual(exits.find(e=>e.dir==='s').possibleTargets,[ridge,tower]);
    }
  }
});
