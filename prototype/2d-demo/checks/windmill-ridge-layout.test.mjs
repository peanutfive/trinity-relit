import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';

const north='ranch_foothills',south='southern_foothills';
const aroundMill=[[243,181],[263,179],[301,180],[327,169],[337,163]];
const walks={
  under_windmill:[
    ['n',north,'s',[[211,117],[218,88],[225,62],[232,34]]],
    ['ne',north,'sw',[...aroundMill,[352,125],[374,98],[396,72],[415,41]]],
    ['e',north,'w',[...aroundMill,[372,169],[413,171],[462,173]]],
    ['se',south,'nw',[[243,181],[263,179],[307,191],[343,213],[380,227],[399,241],[415,253]]],
    ['s',south,'n',[[193,200],[231,221],[252,243],[267,274]]],
  ],
  south_reservoir:[
    ['e',south,'nw',[[345,137],[374,147],[408,149],[436,151],[462,152]]],
    ['se',south,'nw',[[298,155],[311,180],[333,204],[354,227],[372,254]]],
    ['s',south,'n',[[225,157],[231,188],[241,216],[256,245],[267,273]]],
    ['sw',south,'ne',[[156,168],[146,193],[130,216],[110,238],[96,257]]],
  ],
};

for(const [from,paths] of Object.entries(walks)){
  test(from+' 的山路绕过库岸和风车，山脚来向及所有原版返程在画中地面连通',()=>{
    const scene=SCENES[from];
    for(const [dir,to,side,path] of paths){
      const state=new GameState();state.chapter='ranch';state.room=from;
      const sourceExits=sceneExits(from,state),exit=sourceExits.find(e=>e.dir===dir);
      assert.equal(exit.target,to);assert.deepEqual(path.at(-1),[exit.x,exit.y]);
      assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
      for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]),dir+' '+path[i]);
      const [x,y]=path.at(-2);assert.ok(approachingExit(exit,{x,y},exit));
      RANCH_STORY_ROOMS[from].exits(state)[dir].act(state);
      state.chapter='desert';state.room=to;
      const hills=SCENES[to],hillExits=sceneExits(to,state);
      const arrival=roomArrival(hills,{fromRoom:from,direction:dir,exits:hillExits});
      assert.equal(arrival.entrance,side);assert.ok(arrival.matched);
      assert.ok(isSegmentWalkable(hills,arrival,hills.exitAnchors[side]));
      assert.ok(hillExits.every(e=>exitDistance(e,arrival)>e.radius+7));
      for(const back of hillExits.filter(e=>e.target===from)){
        const landing=roomArrival(scene,{fromRoom:to,direction:back.dir,exits:sourceExits});
        assert.ok(landing.matched);
        assert.ok(sourceExits.every(e=>exitDistance(e,landing)>e.radius+7));
        assert.ok(isSegmentWalkable(scene,landing,scene.exitAnchors[landing.entrance]));
        assert.deepEqual(findPath(scene,landing,scene.spawn).at(-1),scene.spawn);
      }
    }
  });
}

test('地面支路避开风车支架、库壁和岔口之间的成丛灌木',()=>{
  for(const [room,points] of [
    ['under_windmill',[[246,157],[313,164],[281,141],[78,129],[196,267],[439,145]]],
    ['south_reservoir',[[221,89],[172,107],[280,68],[363,180],[233,269],[33,246]]],
  ]){
    for(const point of points)assert.ok(isBlocked(SCENES[room],...point),room+' '+point);
  }
});
