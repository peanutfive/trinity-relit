import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {createPrologueSession} from '../engine-adapter.js';
import {roomArrival} from '../arrivals.js';
import {pointInPolygon,exitDistance,findPath,nearestExitPoint} from '../world.js';

function hits(scene,x,y){
  return scene.exits.filter(exit=>{
    const area=scene.exitPointerPolygons?.[exit.dir];
    return !exit.locked && area && pointInPolygon(x,y,area);
  }).map(exit=>exit.dir);
}

test('初次试玩两处未命中的北路点击均沿花园正门通往大道',async()=>{
  for(const [x,y] of [[645,114],[639,35]]){
    const engine=createPrologueSession();engine.moveTo(engine.state.room);
    const scene=SCENES.palace_gate;
    // 1280 × 820 viewport, with a 26 px band above the 1280 × 768 stage.
    const point={x:x*480/1280,y:(y-26)*288/768};
    const [direction]=hits(scene,point.x,point.y);
    assert.equal(direction,'n');
    const exit=sceneExits('palace_gate',engine.state).find(e=>e.dir===direction);
    assert.ok(exitDistance(exit,point)>13,'复现位置在旧半径之外');
    const path=findPath(scene,scene.spawn,nearestExitPoint(exit,point),{nearest:true});
    assert.deepEqual(path.at(-1),[exit.x,exit.y]);
    await engine.processInput(direction);
    assert.equal(engine.state.room,'broad_walk');
  }
});

test('点击首次复测中雕像前的脚印会走向东侧池塘，来路与雕像本身分离',()=>{
  const scene=SCENES.broad_walk;
  const x=938*480/1280,y=(526-26)*288/768;
  assert.deepEqual(hits(scene,x,y),['e']);
  assert.deepEqual(hits(scene,364,162),[]);
  const east=scene.exits.find(e=>e.dir==='e');
  assert.equal(east.target,'round_pond');
  assert.deepEqual(findPath(scene,{x:189,y:184},east).at(-1),[east.x,east.y]);
  assert.ok(east.x>450);
});

test('序章各条视野末端均按画面选路，斜路不抢主路',()=>{
  const painted={
    palace_gate:{n:[230,1],e:[479,169]},
    broad_walk:{n:[258,1],s:[182,287],e:[479,200]},
    flower_walk:{n:[241,2],w:[.5,151]},
    the_wabe:{n:[241,1],nw:[57,101],ne:[404,94],sw:[78,233],se:[405,243]},
    round_pond:{n:[259,2],ne:[429,2],nw:[2,62],w:[1,180],e:[479,218],s:[265,287]},
    black_lion_gate:{e:[479,226],s:[103,287]},
    inverness_terrace:{w:[1,101],e:[479,86],sw:[2,264],s:[217,287],se:[478,286]},
    lancaster_gate:{w:[1,154],sw:[166,287],s:[299,286]},
    lancaster_walk:{w:[1,183],n:[229,1],s:[212,286]},
  };
  for(const [room,samples] of Object.entries(painted)){
    const scene=SCENES[room];
    for(const [dir,point] of Object.entries(samples)){
      assert.deepEqual(hits(scene,...point),[dir],room+' '+dir);
      const exit=scene.exits.find(e=>e.dir===dir);
      assert.equal(exit.interactionOnly,false);
      assert.deepEqual(hits(scene,exit.x,exit.y),[dir]);
    }
  }
});

test('保留回程落点、未开放的草坪和水面，点击房内路面不会自动回头',()=>{
  for(const scene of Object.values(SCENES)){
    if(scene.chapter!=='prologue')continue;
    assert.deepEqual(hits(scene,...scene.spawn),[]);
    for(const exit of scene.exits){
      if(exit.interactionOnly||exit.locked)continue;
      const landing=roomArrival(scene,{fromRoom:exit.target,exits:scene.exits,direction:'s'});
      assert.deepEqual(hits(scene,landing.x,landing.y),[],scene.roomId+' '+exit.dir);
    }
  }
  for(const [room,x,y] of [
    ['palace_gate',251,88],['broad_walk',240,237],['flower_walk',32,162],
    ['round_pond',240,36],['round_pond',405,38],['lancaster_gate',203,212],
    ['lancaster_walk',322,194],['lancaster_walk',456,192],['long_water',202,247],
  ])assert.deepEqual(hits(SCENES[room],x,y),[],room);
});
