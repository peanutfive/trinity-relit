import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {sceneExits,activeSceneLayout} from '../scene-manifest.js';
import {isRanchTrail,ranchClue,sandApproach,sandForecast} from '../ranch-exploration.js';
import {exitDistance,isSegmentWalkable,approachingExit,pointInPolygon} from '../world.js';
import {shepherdPresent} from '../desert-clock.js';

const wall='desert_blockhouse';
function late(elapsed){
  const s=new GameState();
  s.room=wall;s.chapter='desert';s.wear('watch');
  s.setCnt('desert_clock_arrival_turn',300);s.turns=300+elapsed;
  return s;
}

test('撤犬后七条长路都先靠近，西北依旧是直接绕墙的一拍',()=>{
  const s=late(118),before=s.serialize(),scene=activeSceneLayout(wall,s);
  const exits=sceneExits(wall,s);
  assert.equal(exits.length,8);
  for(const e of exits){
    assert.ok(isRanchTrail(wall,e),e.dir);
    const p=sandApproach(wall,e,{x:235,y:205},e);
    if(e.dir==='nw'){
      assert.equal(p,null);
      assert.match(sandForecast(s,e,false,true),/15秒.*来不及折返/);
      continue;
    }
    assert.ok(pointInPolygon(e.x,e.y,scene.exitPointerPolygons[e.dir]));
    assert.ok(p && exitDistance(e,p)>e.radius && exitDistance(e,p)<55,e.dir);
    assert.ok(isSegmentWalkable(scene,p,e),e.dir);
    assert.ok(approachingExit(e,p,e),e.dir);
    assert.equal(sandApproach(wall,e,p),null);
    for(const touch of [true,false])assert.equal(sandForecast(s,e,false,touch),'赶路也来不及');
  }
  assert.match(ranchClue(s),/西北.*15秒.*正北.*来不及折返/);
  assert.deepEqual(s.serialize(),before);
});

test('广播当拍犬仍在，西南不能赶路。最后一刻和未佩表时均不承诺绕墙可行',()=>{
  const recall=late(117),sw=sceneExits(wall,recall).find(e=>e.dir==='sw');
  assert.ok(shepherdPresent(recall)&&sw.locked);
  assert.equal(isRanchTrail(wall,sw),false);
  assert.equal(sandApproach(wall,sw,{x:235,y:205}),null);
  const s=late(124),corner=sceneExits(wall,s).find(e=>e.dir==='nw');
  assert.equal(sandForecast(s,corner,false,false),'来不及了');
  assert.match(ranchClue(s),/连绕过墙角也来不及/);
  s.take('watch');
  assert.doesNotMatch(ranchClue(s),/最后|来不及|秒|分钟/);
  assert.equal(sandForecast(s,corner,false,true),'');
});
