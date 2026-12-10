import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {roomArrival} from '../arrivals.js';
import {findPath,isBlocked,isSegmentWalkable,exitDistance,approachingExit} from '../world.js';

const ranch='se_ranch',flat='highway_eastern_desert',hills='southern_foothills';
const washes={
  sw:[[232,141],[210,161],[177,180],[137,201],[102,216],[67,242],[16,273]],
  s:[[238,144],[236,174],[242,198],[244,223],[242,247],[238,274]],
  se:[[252,139],[281,167],[317,190],[358,214],[395,236],[449,269]],
};

function checkLanding(from,direction,to,exits,point,entry){
  const scene=SCENES[to],arrival=roomArrival(scene,{fromRoom:from,direction,exits});
  assert.deepEqual([arrival.x,arrival.y],point);assert.equal(arrival.entrance,entry);assert.ok(arrival.matched);
  assert.ok(exits.every(exit=>exitDistance(exit,arrival)>exit.radius+7));
  const exit=exits.find(option=>option.dir===entry);assert.ok(exitDistance(exit,arrival)<60);
  assert.deepEqual(findPath(scene,arrival,exit).at(-1),[exit.x,exit.y]);
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
}

test('从牧场东南角沿三条沙径能走通，院墙、房屋和蓄水池仍挡住双脚',()=>{
  const scene=SCENES[ranch];
  for(const [direction,path] of Object.entries(washes)){
    const exit=scene.exits.find(option=>option.dir===direction);
    assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
    for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]),direction);
    assert.deepEqual([exit.x,exit.y],path.at(-1));
    const [x,y]=path.at(-2);assert.ok(approachingExit(exit,{x,y},exit));
    assert.ok(!approachingExit(exit,exit,{x,y}));
  }
  for(const point of [[120,51],[172,117],[222,73],[380,71]])assert.ok(isBlocked(scene,...point),point);
});

test('三条沙径各在对应肩口落脚，山麓的两条返程都通，未从牧场抵达时保留原有边界',()=>{
  for(const [direction,to,arrival,entry,returns] of [
    ['sw',flat,[364,148],'ne',[['ne',[58,246],'sw']]],
    ['s',hills,[180,195],'n',[['n',[242,237],'s'],['nw',[411,245],'se']]],
    ['se',hills,[103,184],'nw',[['n',[242,237],'s'],['nw',[411,245],'se']]],
  ]){
    const state=new GameState();state.room=ranch;state.chapter='ranch';
    const routes=sceneExits(ranch,state);
    RANCH_STORY_ROOMS[ranch].exits(state)[direction].act(state);
    state.room=to;state.chapter='desert';
    const exits=sceneExits(to,state);
    checkLanding(ranch,direction,to,exits,arrival,entry);
    for(const [back,feet,side] of returns){
      assert.equal(exits.find(exit=>exit.dir===back)?.target,ranch);
      assert.ok(!sceneBoundaries(to,state).some(boundary=>boundary.dir===back));
      checkLanding(to,back,ranch,routes,feet,side);
    }
  }
  const unseen=new GameState();unseen.room=hills;unseen.chapter='desert';
  for(const direction of ['n','nw'])assert.ok(sceneBoundaries(hills,unseen).some(edge=>edge.dir===direction));
});
