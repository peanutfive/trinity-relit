import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';

const ranch='sw_ranch',flat='highway_eastern_desert';
const paths={
  nw:[[146,97],[117,80],[86,59],[53,40],[21,25]],
  w:[[141,159],[101,150],[55,132],[18,119]],
  sw:[[153,184],[113,196],[69,216],[20,239]],
  s:[[166,192],[186,221],[219,244],[245,262],[252,274]],
};
const opposite={n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e',nw:'se'};

function landing(from,dir,to,exits,actualEntrance){
  const scene=SCENES[to],arrival=roomArrival(scene,{fromRoom:from,direction:dir,exits});
  assert.equal(arrival.entrance,actualEntrance);assert.ok(arrival.matched);
  const entry=exits.find(e=>e.dir===actualEntrance);
  assert.ok(exitDistance(entry,arrival)<62);
  assert.ok(exits.every(e=>exitDistance(e,arrival)>e.radius+7));
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
  assert.deepEqual(findPath(scene,arrival,entry).at(-1),[entry.x,entry.y]);
}

test('西南墙外的四个沙地出口可以沿实景连续行走，入口不会挤进围墙或贴上出口',()=>{
  const scene=SCENES[ranch];
  for(const [dir,path] of Object.entries(paths)){
    const exit=scene.exits.find(e=>e.dir===dir);
    assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
    for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]),dir);
    const [x,y]=path.at(-2);assert.ok(approachingExit(exit,{x,y},exit));
    assert.equal(approachingExit(exit,exit,{x,y}),false);
    const state=new GameState();state.chapter='ranch';state.room=ranch;
    RANCH_STORY_ROOMS[ranch].exits(state)[dir].act(state);state.room=flat;state.chapter='desert';
    const exits=sceneExits(flat,state);
    landing(ranch,dir,flat,exits,opposite[dir]);
    for(const back of ['n','ne','e','se']){
      assert.equal(exits.find(e=>e.dir===back)?.target,ranch);
      landing(flat,back,ranch,scene.exits,opposite[back]);
    }
  }
  const closed={...scene,obstacles:scene.doorPlacement.closedObstacles};
  for(const [x,y] of [[245,109],[325,129],[206,65],[27,268]])assert.ok(isBlocked(closed,x,y));
});

test('从塔南入荒地后每个随机结果分别使用目的地实际路口，解锁的方向不再显示未开放标记',()=>{
  const state=new GameState();state.chapter='desert';state.room='south_of_tower';
  DESERT_ROOMS[state.room].exits(state).se.act(state);state.room=flat;
  const exits=sceneExits(flat,state),bounds=sceneBoundaries(flat,state);
  for(const [dir,alternatives] of [
    ['n',[['shallow_crater','s'],[ranch,'s']]],
    ['ne',[['nw_ranch','sw'],[ranch,'sw']]],
    ['e',[['southern_foothills','w'],[ranch,'w']]],
  ]){
    assert.deepEqual(exits.find(e=>e.dir===dir)?.possibleTargets,alternatives.map(([id])=>id));
    assert.ok(!bounds.some(e=>e.dir===dir));
    for(const [to,entrance] of alternatives)landing(flat,dir,to,SCENES[to].exits,entrance);
  }
});
