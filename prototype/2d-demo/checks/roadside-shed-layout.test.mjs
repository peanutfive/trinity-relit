import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';

const room='tower_roadside_shed', junction='tower_far_south_highway';
const shed=SCENES[room];

test('沿弯曲公路到棚屋和北返均在来路内侧站稳，棚外地面与建筑、远景、石块分开',()=>{
  for(const [a,dir,b,back,spot] of [
    [junction,'s',room,'n',[178,135]], [room,'n',junction,'s',[236,237]],
  ]){
    const exit=SCENES[a].exits.find(candidate=>candidate.dir===dir);
    assert.equal(exit.target,b);
    const destination=SCENES[b];
    const arrival=roomArrival(destination,{fromRoom:a,direction:dir,exits:destination.exits});
    assert.equal(arrival.entrance,back);
    assert.deepEqual([arrival.x,arrival.y],spot);
    assert.ok(destination.exits.every(exit=>exitDistance(exit,arrival)>exit.radius+7));
    assert.deepEqual(findPath(destination,arrival,destination.spawn).at(-1),destination.spawn);
  }
  const points=[[178,137],[184,134],[193,129],[201,126],[211,121],[213,120],[216,121]];
  let from=shed.spawn;
  for(const point of points){
    assert.ok(!isBlocked(shed,...point));
    assert.deepEqual(findPath(shed,from,point).at(-1),point);
    from=point;
  }
  for(const point of [[94,154],[155,145],[20,263],[39,223],[430,237],[320,124],[403,108]]){
    assert.ok(isBlocked(shed,...point),point);
  }
  assert.ok(approachingExit(shed.exits[0],{x:196,y:128},{x:198,y:127}));
});

test('靠近棚屋、公路、山脊可以细看；空地倾听直接返回环境听觉命令',()=>{
  const spots=[
    ['shed',[92,133],'examine shed'],['road',[183,131],'examine road'],
    ['mountains',[440,99],'examine mountains'],['ambient',[350,122],'listen'],
  ];
  for(const [noun,[x,y],command] of spots){
    const object=pointerTarget(shed.objects,{x,y});
    assert.equal(object?.id,room+':'+noun);
    assert.deepEqual(findPath(shed,shed.spawn,object).at(-1),[object.x,object.y]);
    assert.equal(nearbyTarget(shed.objects,{x:object.x,y:object.y,face:'up'})?.id,object.id);
    assert.equal(resolveInteraction({room},object,{heldItem:'spade'}),command);
  }
  for(const [x,y] of [[178,137],[201,126],[213,120]])assert.ok(!pointerTarget(shed.objects,{x,y}));
});
