import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';

const crater='shallow_crater',flat='highway_eastern_desert';
const washes={
  s:[[227,212],[237,230],[237,248],[239,263],[239,274]],
  sw:[[108,190],[89,201],[72,210],[65,218],[73,228],[88,238],[98,247],[87,261],[68,275]],
};

test('浅坑南沟和西南弯沟每段脚步连通，沟外岩棚仍挡住人物',()=>{
  const scene=SCENES[crater];
  for(const [dir,path] of Object.entries(washes)){
    assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[endX,endY]=path[i],steps=Math.ceil(Math.hypot(endX-x,endY-y));
      for(let step=0;step<=steps;step++){
        assert.ok(!isBlocked(scene,x+(endX-x)*step/steps,y+(endY-y)*step/steps),dir+' '+i);
      }
    }
    const exit=scene.exits.find(e=>e.dir===dir),[a,b]=path.at(-2);
    assert.ok(approachingExit(exit,{x:a,y:b},exit));
    assert.equal(approachingExit(exit,exit,{x:a,y:b}),false);
  }
  for(const [x,y] of [[142,248],[177,274],[285,259],[316,276],[39,238],[124,266]])assert.ok(isBlocked(scene,x,y));
});

test('两沟入荒地后只显示真实返程，北和东北分别落在浅坑两道干沟的内侧',()=>{
  for(const [dir,edge,arrivalPoint] of [['s','n',[237,154]],['sw','ne',[364,148]]]){
    const state=new GameState();state.chapter='desert';state.room=crater;
    DESERT_ROOMS[crater].exits(state)[dir].act(state);state.room=flat;
    const exits=sceneExits(flat,state),bounds=sceneBoundaries(flat,state);
    const landing=roomArrival(SCENES[flat],{fromRoom:crater,direction:dir,exits});
    assert.deepEqual([landing.x,landing.y],arrivalPoint);
    assert.equal(landing.entrance,edge);assert.ok(landing.matched);
    assert.ok(exits.every(e=>exitDistance(e,landing)>e.radius+7));
    for(const [back,entrance,point] of [['n','s',[237,241]],['ne','sw',[98,246]]]){
      assert.equal(exits.find(e=>e.dir===back)?.target,crater);
      assert.ok(!bounds.some(boundary=>boundary.dir===back));
      const s=SCENES[crater],where=roomArrival(s,{fromRoom:flat,direction:back,exits:s.exits});
      assert.deepEqual([where.x,where.y],point);assert.equal(where.entrance,entrance);
      assert.ok(s.exits.every(e=>exitDistance(e,where)>e.radius+7));
      assert.deepEqual(findPath(s,where,s.spawn).at(-1),s.spawn);
    }
  }
  const state=new GameState();state.chapter='desert';state.room='south_of_tower';
  DESERT_ROOMS[state.room].exits(state).se.act(state);state.room=flat;
  const exits=sceneExits(flat,state),bounds=sceneBoundaries(flat,state);
  assert.deepEqual(exits.find(e=>e.dir==='n')?.possibleTargets,[crater,'sw_ranch']);
  assert.deepEqual(exits.find(e=>e.dir==='ne')?.possibleTargets,['nw_ranch','sw_ranch']);
  for(const dir of ['n','ne'])assert.ok(!bounds.some(e=>e.dir===dir));
});

test('浅坑的东北沙沟与旧东口能分别进出，沟外石脊阻挡两脚',()=>{
  const state=new GameState();state.chapter='desert';state.room=crater;
  state.visited.add('desert_6');
  const scene=SCENES[crater],exits=sceneExits(crater,state);
  for(const [dir,to,path] of [
    ['ne','ranch_foothills',[[322,168],[342,151],[364,134],[385,117],[401,99],[410,92]]],
    ['e','desert_6',[[375,148],[408,142],[436,135],[450,129],[464,126]]],
  ]){
    const exit=exits.find(e=>e.dir===dir);assert.equal(exit.target,to);
    assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
    for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]),String(path[i]));
    assert.deepEqual(path.at(-1),[exit.x,exit.y]);
  }
  for(const point of [[344,105],[431,104],[381,109]])assert.ok(isBlocked(scene,...point));
});

test('塔东和浅坑的五条来路分别抵达山麓肩口，向西与西南按实际路口折回',()=>{
  const hill='ranch_foothills',east='east_of_tower';
  for(const [source,dir,entry,feet,returns] of [
    [east,'ne','sw',[111,238],['sw','w','nw']],
    [east,'e','w',[61,185],['sw','w','nw']],
    [east,'se','nw',[78,165],['sw','w','nw']],
    [crater,'e','w',[61,185],['sw','w']],
    [crater,'ne','sw',[111,238],['sw','w']],
  ]){
    const state=new GameState();state.chapter='desert';state.room=source;
    DESERT_ROOMS[source].exits(state)[dir].act(state);state.room=hill;
    const exits=sceneExits(hill,state),scene=SCENES[hill];
    const entrySpot=roomArrival(scene,{fromRoom:source,direction:dir,exits});
    assert.ok(entrySpot.matched);assert.equal(entrySpot.entrance,entry);
    assert.deepEqual([entrySpot.x,entrySpot.y],feet);
    assert.ok(exits.every(exit=>exitDistance(exit,entrySpot)>exit.radius+7));
    assert.deepEqual(findPath(scene,entrySpot,scene.spawn).at(-1),scene.spawn);
    for(const back of returns){
      assert.equal(exits.find(e=>e.dir===back).target,source);
      assert.ok(!sceneBoundaries(hill,state).some(e=>e.dir===back));
      state.room=source;
      const dest=SCENES[source],spot=roomArrival(dest,{fromRoom:hill,direction:back,exits:sceneExits(source,state)});
      const landings=source===crater?{sw:['ne',375,134],w:['e',430,139]}:{sw:['ne',376,159],w:['e',420,177],nw:['se',352,221]};
      const [side,x,y]=landings[back];
      assert.ok(spot.matched);assert.equal(spot.entrance,side);assert.deepEqual([spot.x,spot.y],[x,y]);
      assert.ok(isSegmentWalkable(dest,spot,dest.exitAnchors[side]));
      assert.deepEqual(findPath(dest,spot,dest.spawn).at(-1),dest.spawn);
    }
  }
});

test('北麓向西随机抵达浅坑，当前存档的东路决定从哪道沟落地',()=>{
  const hill='ranch_foothills';
  for(const legacy of [false,true]){
    const state=new GameState();state.chapter='ranch';state.room='nw_ranch';
    if(legacy)state.visited.add('desert_6');
    RANCH_STORY_ROOMS[state.room].exits(state).n.act(state);
    state.chapter='desert';state.room=hill;
    assert.deepEqual(sceneExits(hill,state).find(e=>e.dir==='w').possibleTargets,['east_of_tower',crater]);
    state.room=crater;
    const exits=sceneExits(crater,state),scene=SCENES[crater];
    for(const direction of ['w','sw']){
      const landing=roomArrival(scene,{fromRoom:hill,direction,exits});
      const east=!legacy && direction==='w';
      assert.deepEqual([landing.entrance,landing.x,landing.y],east?['e',430,139]:['ne',375,134]);
      assert.ok(landing.matched);
      assert.ok(exits.every(exit=>exitDistance(exit,landing)>exit.radius+7));
      assert.ok(isSegmentWalkable(scene,landing,scene.exitAnchors[landing.entrance]));
    }
  }
});
