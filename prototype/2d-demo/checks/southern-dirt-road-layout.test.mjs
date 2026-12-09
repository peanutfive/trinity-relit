import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,leavingBoundaryExit} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';

const dirt='southern_dirt_road',fork='tower_far_south_highway',shed='tower_roadside_shed',flat='highway_eastern_desert';

function checkArrival(from,direction,to,reverse,exits){
  const scene=SCENES[to],arrival=roomArrival(scene,{fromRoom:from,direction,exits});
  const exit=exits.find(item=>item.dir===reverse);
  assert.equal(arrival.entrance,reverse);
  assert.ok(exits.every(item=>exitDistance(item,arrival)>item.radius+7));
  assert.ok(exitDistance(exit,arrival)<60);
  assert.deepEqual(findPath(scene,scene.spawn,arrival).at(-1),[arrival.x,arrival.y]);
  assert.deepEqual(findPath(scene,arrival,exit).at(-1),[exit.x,exit.y]);
}

test('从四个入口抵达南部土路后，可沿来路回到对应的公路、棚边或荒地',()=>{
  for(const [from,dir,reverse] of [[fork,'e','w'],[fork,'se','nw'],[shed,'se','nw'],[flat,'s','n']]){
    const state=new GameState();state.chapter='desert';state.room=from;
    DESERT_ROOMS[from].exits(state)[dir].act(state);state.room=dirt;
    const exits=sceneExits(dirt,state);
    checkArrival(from,dir,dirt,reverse,exits);
    const westDestination=from===shed?shed:fork;
    for(const [back,to,entrance] of [['n',flat,'s'],['nw',westDestination,'se'],
      ['w',westDestination,from===shed?'se':'e']]){
      assert.equal(exits.find(e=>e.dir===back)?.target,to);
      checkArrival(dirt,back,to,entrance,SCENES[to].exits);
    }
  }
});

test('三个南向边界可走到且只对向外移动响应，折回不会重触',()=>{
  const scene=SCENES[dirt];
  for(const dir of ['sw','s','se']){
    const exit=scene.exits.find(e=>e.dir===dir),[dx,dy]=exit.approach;
    assert.ok(exit.locked);
    assert.deepEqual(findPath(scene,scene.spawn,exit).at(-1),[exit.x,exit.y]);
    const inside={x:exit.x-dx*2,y:exit.y-dy*2};
    assert.ok(approachingExit(exit,inside,exit));
    assert.equal(approachingExit(exit,exit,inside),false);
    assert.equal(leavingBoundaryExit(exit,exit,{x:-dx,y:-dy}),false);
    assert.deepEqual(findPath(scene,exit,scene.spawn).at(-1),scene.spawn);
  }
});

test('可从站脚处观察土路、灰塔及东山，地物热区不会抢过场或遮住地面',()=>{
  const scene=SCENES[dirt];
  for(const [noun,x,y] of [['road',106,156],['tower',24,99],['mountains',433,98]]){
    const target=pointerTarget(scene.objects,{x,y});
    assert.equal(target?.id,dirt+':'+noun);
    assert.equal(nearbyTarget(scene.objects,{...target,face:'up'})?.id,target.id);
    assert.deepEqual(findPath(scene,scene.spawn,target).at(-1),[target.x,target.y]);
  }
  for(const exit of scene.exits)assert.ok(!pointerTarget(scene.objects,exit));
  for(const [x,y] of [[43,195],[411,223],[235,96]])assert.ok(isBlocked(scene,x,y));
  for(const p of [[44,120],[79,138],[115,160],[146,184],[177,218],[212,254]]){
    assert.deepEqual(findPath(scene,scene.spawn,p).at(-1),p);
  }
});
