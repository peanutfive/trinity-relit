import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {isBlocked} from '../world.js';
import {SCENES} from '../scene-manifest.js';
import {gardenTargets,cycleGardenTarget} from '../garden-interaction.js';
import {keyboardInteraction} from '../interaction-context.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';
import {canSelectNearby,meadowGustLine,meadowWobble,wabeClue,threadDetail,dialFocus} from '../wabe-exploration.js';

async function start(room){
  const engine=createPrologueSession();
  await engine.transitionChapter({to:'wabe',roomCandidates:[room]});
  return engine;
}

test('白门后从南侧石沿看日晷，刮擦声出现时才晃动，随后归位',async()=>{
  const e=await start('meadow'),s=e.state,observed=new Set();
  const feet={x:235,y:198,face:'up'};
  assert.equal(isBlocked(SCENES.meadow,feet.x,feet.y),false);
  const target=gardenTargets(getHotspots(s),feet).find(o=>o.id==='meadow:sundial');
  assert.equal(keyboardInteraction(s,target).command,'examine sundial');
  assert.match(wabeClue(s,observed),/草地中央/);
  observed.add(target.id);assert.match(wabeClue(s,observed),/石阶/);
  assert.ok(meadowGustLine('日晷上的指针微微晃动'));
  assert.equal(meadowGustLine('一束金色阳光'),false);
  assert.equal(meadowWobble(-1),0);
  assert.ok(meadowWobble(.12)<0 && meadowWobble(.36)>0);
  assert.equal(meadowWobble(1.8),0);
});

test('盘面与螺孔能独立选择，切换不耗时，反向螺纹只在实际碰壁后提示',async()=>{
  const e=await start('vertex'),s=e.state;
  s.take('gnomon');
  const observed=new Set(),snapshot=s.serialize(),list=getHotspots(s);
  const feet={x:234,y:182,face:'up'};
  const hole=list.find(o=>o.id==='vertex:hole');
  assert.ok(canSelectNearby(s));
  assert.equal(cycleGardenTarget(list,feet,'vertex:sundial').id,hole.id);
  assert.deepEqual(dialFocus(hole).focusPoint,[245,123]);
  assert.equal(keyboardInteraction(s,hole).hint,'查看螺纹孔');
  assert.equal(keyboardInteraction(s,null,{heldItem:'gnomon'}).command,'examine bolt');
  assert.equal(keyboardInteraction(s,hole,{heldItem:'gnomon'}).command,'put gnomon in hole');
  assert.deepEqual(threadDetail(s,'examine hole'),{holeThread:'right'});
  assert.deepEqual(threadDetail(s,'examine bolt'),{boltThread:'left'});
  observed.add(hole.id);
  assert.doesNotMatch(wabeClue(s,observed),/相反/);
  assert.deepEqual(s.serialize(),snapshot);
  await e.processInput('put gnomon in hole');
  assert.deepEqual(threadDetail(s,'put gnomon in hole'),{holeThread:'right',boltThread:'left'});
  observed.add('vertex:threads-mismatch');
  assert.match(wabeClue(s,observed),/相反/);
  await installCarriedGnomon(e);
  assert.equal(threadDetail(s,'put gnomon in hole'),null);
  assert.doesNotMatch(wabeClue(s,observed),/相反/);
  const ring=getHotspots(s).find(o=>o.id==='vertex:ring');
  observed.add(ring.id);
  assert.equal(keyboardInteraction(s,ring,{observed}).hint,'转动符号环');
  await e.processInput('push lever');
  assert.match(wabeClue(s,observed),/停下/);
});

test('朽木的提示随搬动和拾取更新，特殊场景保留各自的控制方式',async()=>{
  const e=await start('south_bog'),s=e.state,observed=new Set(['south_bog:log']);
  assert.match(wabeClue(s,observed),/用力/);
  await e.processInput('move log');
  assert.match(wabeClue(s,observed),/磷光/);
  await e.processInput('take splinter');
  assert.match(wabeClue(s,observed),/木片/);
  for(const room of ['the_river','inside_crypt','under_cliff'])
    assert.equal(canSelectNearby({room,chapter:'wabe'}),false);
});
