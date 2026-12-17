import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';

const road='tower_far_south_highway',flat='junction_western_desert';

function arrivalsFit(state,from,direction,to,side,feet){
  const route=DESERT_ROOMS[from].exits(state)[direction];
  assert.ok((route.possibleTargets??[route.to]).includes(to));
  route.act?.(state,undefined,to);state.room=to;
  const scene=SCENES[to],exits=sceneExits(to,state);
  const landing=roomArrival(scene,{fromRoom:from,direction,exits});
  assert.deepEqual([landing.entrance,landing.x,landing.y],[side,...feet]);
  assert.ok(landing.matched);assert.ok(exits.every(e=>exitDistance(e,landing)>e.radius+7));
  assert.ok(isSegmentWalkable(scene,landing,scene.exitAnchors[side]));
  assert.deepEqual(findPath(scene,landing,scene.spawn).at(-1),scene.spawn);
}

test('岔口西与西南两处路缘分开，分别进入荒地的东和东北肩口，向任一来路可以折回',()=>{
  for(const [out,edge,feet,trail] of [
    ['w','e',[423,140],[[145,164],[99,165],[52,164],[16,164]]],
    ['sw','ne',[351,142],[[157,220],[135,234],[113,249],[93,261]]],
  ]){
    for(let i=1;i<trail.length;i++)assert.ok(isSegmentWalkable(SCENES[road],trail[i-1],trail[i]));
    for(const [back,entrance,returnFeet] of [['e','w',[58,164]],['ne','sw',[124,239]]]){
      const state=new GameState();state.chapter='desert';state.room=road;
      arrivalsFit(state,road,out,flat,edge,feet);
      arrivalsFit(state,flat,back,road,entrance,returnFeet);
    }
  }
});

test('棚后西面三条路与荒地东面三条路均能走到，返程落在各自的入口',()=>{
  const shed='tower_roadside_shed';
  const routes=[['sw','ne',[351,142],[137,241]],['w','e',[423,140],[60,247]],['nw','se',[365,239],[15,189]]];
  for(const [out,entry,feet] of routes){
    for(const [side,back,,returnFeet] of routes){
      const state=new GameState();state.chapter='desert';state.room=shed;
      arrivalsFit(state,shed,out,flat,entry,feet);
      arrivalsFit(state,flat,back,shed,side,returnFeet);
    }
  }
  assert.ok(isSegmentWalkable(SCENES[shed],[15,189],[15,148]));
  assert.ok(isBlocked(SCENES[shed],31,146));
});

test('荒地的远塔及山脊可以从脚下查看，砾石带通向边界，成簇巨石挡住脚步',()=>{
  const state=new GameState();state.chapter='desert';state.room=road;
  DESERT_ROOMS[road].exits(state).w.act?.(state,undefined,flat);state.room=flat;
  const scene=SCENES[flat],exits=sceneExits(flat,state);
  for(const [dir,path] of [
    ['e',[[340,148],[383,143],[423,140],[447,140],[462,140]]],
    ['ne',[[313,156],[343,139],[360,128],[377,117]]],
    ['s',[[237,225],[237,252],[237,274]]],
    ['sw',[[155,226],[119,244],[89,258],[70,270]]],
  ]){
    const edge=exits.find(e=>e.dir===dir);
    assert.equal(edge.locked,['s','sw'].includes(dir));
    assert.deepEqual(path.at(-1),[edge.x,edge.y]);
    path.forEach((p,i)=>assert.ok(isSegmentWalkable(scene,path[i-1]??scene.spawn,p)));
    const [x,y]=path.at(-2);
    assert.ok(approachingExit(edge,{x,y},edge));assert.equal(approachingExit(edge,edge,{x,y}),false);
  }
  for(const [id,point] of [['tower',[284,100]],['mountains',[421,99]]]){
    const target=pointerTarget(scene.objects,{x:point[0],y:point[1]});
    assert.equal(target?.id,flat+':'+id);assert.equal(nearbyTarget(scene.objects,{...target,face:'up'})?.id,target.id);
    assert.ok(exits.every(e=>exitDistance(e,target)>e.radius));
  }
  for(const p of [[42,163],[119,173],[399,187],[448,197],[20,237],[230,94]])assert.ok(isBlocked(scene,...p));
});

test('十字路口和斜向公路的四个入口沿图可走，从荒地北、东北、东按实际目的地落在对应路缘',()=>{
  const cross='tower_desert_crossroads',diagonal='tower_crossroads_highway';
  const landings={
    [cross]:{n:['s',[245,237]]},
    [diagonal]:{n:['s',[236,239]],ne:['sw',[120,237]],e:['w',[56,173]]},
    [road]:{ne:['sw',[124,239]],e:['w',[58,164]]},
  };
  for(const [source,dir,side,feet,path] of [
    [cross,'s','n',[224,153],[[240,211],[245,237],[245,256],[245,275]]],
    [diagonal,'s','n',[224,153],[[236,219],[236,239],[236,254],[236,273]]],
    [diagonal,'sw','ne',[351,142],[[154,206],[134,223],[120,237],[104,249],[92,259]]],
    [diagonal,'w','e',[423,140],[[120,174],[80,173],[56,173],[36,173],[17,173]]],
    [road,'w','e',[423,140],[[145,164],[99,165],[52,164],[16,164]]],
  ]){
    const entryScene=SCENES[source];
    path.forEach((point,i)=>assert.ok(isSegmentWalkable(entryScene,path[i-1]??entryScene.spawn,point)));
    const state=new GameState();state.chapter='desert';state.room=source;
    arrivalsFit(state,source,dir,flat,side,feet);
    const exits=sceneExits(flat,state);
    assert.deepEqual([exits.find(e=>e.dir==='n').x,exits.find(e=>e.dir==='n').y],[224,117]);
    assert.ok(!sceneBoundaries(flat,state).some(edge=>edge.dir==='n'));
    for(const direction of ['n','ne','e']){
      const exit=exits.find(e=>e.dir===direction);
      const destinations=exit.possibleTargets??[exit.target];
      const expected=source===diagonal?[diagonal]:source===road
        ?(direction==='n'?[cross,diagonal]:[road])
        :(direction==='n'?[cross]:[road,diagonal]);
      assert.deepEqual(new Set(destinations),new Set(expected));
      for(const destination of destinations){
        const [back,returnFeet]=landings[destination][direction];
        arrivalsFit(state,flat,direction,destination,back,returnFeet);state.room=flat;
      }
    }
  }
});
