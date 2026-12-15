import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';

const north='ranch_foothills',south='southern_foothills';
const rooms={...RANCH_STORY_ROOMS,...DESERT_ROOMS};
function start(room){
  const state=new GameState();
  state.room=room;state.chapter=SCENES[room].chapter;
  return state;
}
function cross(state,direction,destination,side,feet){
  const from=state.room,rule=rooms[from].exits(state)[direction];
  assert.ok((rule.possibleTargets??[rule.to]).includes(destination));
  rule.act?.(state,undefined,destination);
  state.room=destination;
  const scene=SCENES[destination];state.chapter=scene.chapter;
  const exits=sceneExits(destination,state);
  const arrival=roomArrival(scene,{fromRoom:from,direction,exits});
  assert.deepEqual([arrival.entrance,arrival.x,arrival.y],[side,...feet]);
  assert.ok(arrival.matched);
  assert.ok(exits.every(e=>exitDistance(e,arrival)>e.radius+7));
  // The northeast gap on the north bank bends around a shrub.
  const shoulder=destination==='north_reservoir' && side==='ne'?[356,76]:scene.exitAnchors[side];
  assert.ok(isSegmentWalkable(scene,arrival,shoulder));
  assert.ok(isSegmentWalkable(scene,shoulder,scene.exitAnchors[side]));
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
}

test('西北角东北沙肩与西南角东南冲沟分别进出山脚，路口只响应向外的步伐',()=>{
  const cases=[
    ['nw_ranch','ne',north,'sw',[111,238],'sw',[239,39],
      [[201,96],[214,75],[222,60],[232,45],[244,31],[260,20],[274,12]]],
    ['sw_ranch','se',south,'nw',[103,184],'nw',[312,260],
      [[162,191],[196,214],[239,234],[279,249],[316,261],[354,274]]],
  ];
  for(const [room,dir,to,side,feet,back,returnFeet,path] of cases){
    const state=start(room),scene=SCENES[room],exit=sceneExits(room,state).find(e=>e.dir===dir);
    assert.deepEqual(scene.exitAnchors[dir],path.at(-1));
    assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
    for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
    const [x,y]=path.at(-2);
    assert.ok(approachingExit(exit,{x,y},exit));assert.equal(approachingExit(exit,exit,{x,y}),false);
    cross(state,dir,to,side,feet);
    cross(state,back,room,dir,returnFeet);
  }
  for(const point of [[153,52],[287,43],[249,128]])assert.ok(isBlocked(SCENES.nw_ranch,...point));
});

test('西南角入山后的两片山麓间记住刚走的肩口，岔去两岸也落在岸上路缘',()=>{
  for(const [back,to,side,feet] of [
    ['s',south,'n',[179,209]],['s','north_reservoir','n',[242,100]],
    ['sw','north_reservoir','ne',[345,108]],['sw','ne_ranch','ne',[333,99]],
  ]){
    const state=start('sw_ranch');
    cross(state,'se',south,'nw',[103,184]);
    cross(state,'n',north,'s',[228,236]);
    cross(state,back,to,side,feet);
    if(to===south){
      assert.ok(!sceneBoundaries(south,state).some(e=>e.dir==='nw'));
      assert.deepEqual(new Set(sceneExits(south,state).find(e=>e.dir==='nw').possibleTargets),
        new Set(['highway_eastern_desert','se_yard']));
      cross(state,'n','south_reservoir','s',[248,226]);
    }
  }
});
