import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {createPrologueSession} from '../engine-adapter.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked,isSegmentWalkable} from '../world.js';
import {lancasterSlope} from '../lancaster-paths.js';

const gate=SCENES.lancaster_gate,pond=SCENES.round_pond;
const enter=(scene,fromRoom,direction)=>roomArrival(scene,{fromRoom,direction,exits:scene.exits});
function step(scene,from,to){
  assert.ok(isSegmentWalkable(scene,from,to),JSON.stringify({from,to}));
  return scene.exits.find(exit=>approachingExit(exit,from,to))?.dir;
}

test('西侧铁栏道路全长可以按 A 走出，再按 D 走回路口，不会被西南出口截走',()=>{
  for(const y of [195,209,219]){
    let p={x:223,y};
    while(p.x>12){
      const q={x:p.x-1,y:p.y+lancasterSlope(p.x,p.y,-1)};
      const dir=step(gate,p,q);
      if(dir){
        assert.equal(dir,'w');assert.ok(q.x<=33);break;
      }
      p=q;
    }
    assert.ok(p.x>12);
  }
  let p=enter(gate,'inverness_terrace','e');
  assert.equal(p.entrance,'w');assert.ok(p.x<60);
  while(p.x<210){
    const q={x:p.x+1,y:p.y+lancasterSlope(p.x,p.y,1)};
    assert.equal(step(gate,p,q),undefined);p=q;
  }
});

test('南路按画面分道，左去圆池塘，直行去兰开斯特小路，反向走不换房',()=>{
  for(const [x,dir] of [[163,'sw'],[184,'sw'],[224,'s'],[240,'s'],[274,'s']]){
    const p={x,y:260},q={x,y:265};
    assert.equal(step(gate,p,q),dir);
    assert.equal(step(gate,q,p),undefined);
  }
  const landing=enter(gate,'round_pond','ne');
  assert.equal(landing.entrance,'sw');assert.ok(landing.x<208&&landing.y>235);
  assert.ok(gate.exits.every(e=>exitDistance(e,landing)>e.radius));
  const reverse=enter(pond,'lancaster_gate','sw');
  assert.equal(reverse.entrance,'ne');assert.ok(reverse.x>380&&reverse.y<50);
});

test('大道到圆池塘避开花座，落点四向可移动且可以从步道原路返回',()=>{
  const p=enter(pond,'broad_walk','e');
  assert.ok(isBlocked(pond,44,146));
  for(const [dx,dy]of [[8,0],[-8,0],[0,8],[0,-8]])
    assert.equal(isBlocked(pond,p.x+dx,p.y+dy),false);
  assert.ok(findPath(pond,p,pond.exitAnchors.w).length);
  assert.ok(findPath(pond,p,pond.spawn).length);
});

test('圆池塘西入口可从落点和两侧直接按 A 回大道，按 D 不会误切回去',()=>{
  const p=enter(pond,'broad_walk','e');
  assert.equal(isBlocked(pond,36,159),true,'保留花座碰撞');
  for(let dy=-5;dy<=5;dy++){
    const y=p.y+dy;
    let dir;
    for(let x=p.x;x>12;x--){
      const a={x,y},b={x:x-1,y};
      assert.equal(step(pond,b,a),undefined);
      dir=step(pond,a,b);
      if(dir)break;
    }
    assert.equal(dir,'w','偏移 '+dy+' 像素必须走通西路');
  }
  assert.equal(pond.exits.find(e=>e.dir==='w').target,'broad_walk');
});

test('徒步只能到达告示旁的草坪边沿，读牌不会解锁原版通路',async()=>{
  const e=createPrologueSession();e.moveTo(e.state.room);
  for(const cmd of ['e','n'])await e.processInput(cmd);
  const scene=SCENES.lancaster_walk;
  assert.equal(e.state.room,'lancaster_walk');
  const edge=sceneExits(e.state.room,e.state).find(exit=>exit.dir==='e');
  assert.equal(edge.target,'long_water');assert.equal(edge.locked,true);
  assert.doesNotMatch(edge.label,/长水湖/);
  assert.equal(step(scene,{x:311,y:194},{x:315,y:194}),'e');
  assert.equal(isBlocked(scene,355,194),true);
  for(const cmd of ['e','read notice','e']){
    await e.processInput(cmd);
    assert.equal(e.state.room,'lancaster_walk');
  }
});
