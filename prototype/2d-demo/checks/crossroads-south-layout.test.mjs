import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance,approachingExit,findPath,isBlocked,isSegmentWalkable} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';

const flat='crossroads_southern_desert',sand='tower_southern_desert',cross='tower_desert_crossroads',road='tower_southwest_road';

function checkFeet(state,from,dir,to,side,feet){
  const rule=DESERT_ROOMS[from].exits(state)[dir];
  assert.ok((rule.possibleTargets??[rule.to]).includes(to));
  rule.act?.(state,undefined,to);state.room=to;
  const scene=SCENES[to],exits=sceneExits(to,state),edge=exits.find(e=>e.dir===side);
  const arrival=roomArrival(scene,{fromRoom:from,direction:dir,exits});
  assert.deepEqual([arrival.entrance,arrival.x,arrival.y,arrival.matched],[side,...feet,true]);
  assert.ok(exits.every(e=>exitDistance(e,arrival)>e.radius+7));
  assert.ok(isSegmentWalkable(scene,arrival,edge));assert.ok(approachingExit(edge,arrival,edge));
  assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
}

test('南面荒地沿草丛右侧南行，两处随机落点与两处旧定向回程都在真正的路口',()=>{
  const path=[[267,200],[264,220],[261,235],[260,253],[260,273]],scene=SCENES[sand];
  path.forEach((p,i)=>assert.ok(isSegmentWalkable(scene,path[i-1]??scene.spawn,p)));
  for(const [source,dir,target,feet] of [
    ['sw_of_tower','w',flat,[231,155]],['sw_of_tower','w',cross,[221,142]],
    [cross,'nw',cross,[221,142]],[road,'n',road,[225,138]],
  ]){
    const state=new GameState();state.chapter='desert';state.room=source;
    DESERT_ROOMS[source].exits(state)[dir].act(state);state.room=sand;
    assert.ok(!sceneBoundaries(sand,state).some(e=>e.dir==='s'));
    checkFeet(state,sand,'s',target,'n',feet);
    if(target===flat)checkFeet(state,flat,'n',sand,'s',[261,235]);
  }
});

test('黎明荒地的五道止步边界能走到、能退开，远塔和东方群山能从地平线点中',()=>{
  const state=new GameState();state.chapter='desert';state.room=flat;
  const scene=SCENES[flat],exits=sceneExits(flat,state);
  for(const [dir,path] of [
    ['s',[[235,211],[235,237],[235,258],[235,274]]],
    ['sw',[[175,216],[138,233],[107,253],[74,273]]],
    ['nw',[[173,158],[140,145],[112,132],[79,118]]],
    ['w',[[164,181],[109,178],[67,177],[16,175]]],
    ['se',[[264,208],[290,232],[311,248],[330,263]]],
  ]){
    const edge=exits.find(e=>e.dir===dir);
    assert.ok(edge.locked);assert.deepEqual(path.at(-1),[edge.x,edge.y]);
    path.forEach((p,i)=>assert.ok(isSegmentWalkable(scene,path[i-1]??scene.spawn,p)));
    const [x,y]=path.at(-2);
    assert.ok(approachingExit(edge,{x,y},edge));assert.equal(approachingExit(edge,edge,{x,y}),false);
  }
  for(const [id,x,y] of [['tower',138,103],['mountains',429,97]]){
    const target=pointerTarget(scene.objects,{x,y});assert.equal(target?.id,flat+':'+id);
    assert.equal(nearbyTarget(scene.objects,{...target,face:'up'}).id,target.id);
    assert.ok(exits.every(edge=>exitDistance(edge,target)>edge.radius));
    assert.deepEqual(findPath(scene,scene.spawn,target).at(-1),[target.x,target.y]);
  }
  for(const p of [[41,134],[447,242],[391,250],[220,94]])assert.ok(isBlocked(scene,...p));
});

test('从南部荒地向东或东北分别越过岩簇，返程西行有两个可能去向，入场不会自动折返',()=>{
  const west='junction_western_desert',fork='tower_far_south_highway',diagonal='tower_crossroads_highway';
  for(const [dir,path,side,feet] of [
    ['e',[[337,174],[388,172],[424,173],[445,173],[463,173]],'w',[75,209]],
    ['ne',[[308,155],[338,140],[360,128],[378,119]],'w',[132,246]],
  ]){
    const state=new GameState();state.chapter='desert';state.room=flat;
    const origin=SCENES[flat],scene=SCENES[west];
    path.forEach((p,i)=>assert.ok(isSegmentWalkable(origin,path[i-1]??origin.spawn,p)));
    assert.deepEqual(path.at(-1),origin.exitAnchors[dir]);
    assert.ok(!sceneBoundaries(flat,state).some(e=>e.dir===dir));
    const rule=DESERT_ROOMS[flat].exits(state)[dir];
    assert.equal(rule.to,west);rule.act(state);state.room=west;
    const exits=sceneExits(west,state),landing=roomArrival(scene,{fromRoom:flat,direction:dir,exits});
    assert.deepEqual([landing.entrance,landing.x,landing.y,landing.matched],[side,...feet,true]);
    assert.ok(exits.every(e=>exitDistance(e,landing)>55));
    assert.deepEqual(exits.filter(e=>e.possibleTargets?.includes(flat)).map(e=>e.dir),['w']);
    assert.deepEqual(exits.find(e=>e.dir==='w').possibleTargets,['desert_blockhouse',flat]);
    assert.ok(sceneBoundaries(west,state).every(e=>Math.hypot(e.x-landing.x,e.y-landing.y)>49));
    assert.ok(isSegmentWalkable(scene,landing,scene.spawn));
    for(const departure of ['n','ne','e']){
      const next=exits.find(e=>e.dir===departure);
      assert.deepEqual(new Set(next.possibleTargets),new Set(departure==='n'?[diagonal,cross]:[fork,diagonal]));
      assert.deepEqual(findPath(scene,landing,next).at(-1),[next.x,next.y]);
    }
  }
});
