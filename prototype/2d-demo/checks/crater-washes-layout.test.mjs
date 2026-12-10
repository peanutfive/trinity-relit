import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits,sceneBoundaries} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked} from '../world.js';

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
