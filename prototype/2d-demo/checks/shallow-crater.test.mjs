import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {findPath,isSegmentWalkable,approachingExit} from '../world.js';
import {craterReturnMarker,craterSlope,craterChoices,parseCrater} from '../shallow-crater.js';
import {craterSearchPose} from '../shallow-crater-art.js';

async function arrive(){
  const engine=createPrologueSession(),lines=[];
  engine.ui.text=engine.ui.system=t=>lines.push(t);
  await engine.transitionChapter({to:'islet',roomCandidates:['islet']});
  engine.state.turns=211;engine.state.setFlag('river_ferry_crossed');setShadowSymbol(engine.state,7);
  const act=async input=>{lines.length=0;await engine.processInput(input);return lines.join('\n');};
  for(const cmd of ['enter door','wait','wait','wait','wait','wait','w','d','examine ropes','d','se'])await act(cmd);
  assert.equal(engine.state.room,'shallow_crater');assert.equal(engine.state.turns,241);
  return {engine,act,s:engine.state};
}

test('从西北抵达时路标指回塔底，西口和西北口分开，按 D 沿坡走到坑边',async()=>{
  const {s}=await arrive(),scene=SCENES[s.room],routes=sceneExits(s.room,s);
  const {base_of_tower:nw,south_of_tower:w}=scene.sourceArrivals;
  assert.equal(craterReturnMarker(scene,nw),'nw');
  assert.equal(craterReturnMarker(scene,w),'w');
  assert.equal(craterReturnMarker(scene,{x:170,y:160}),null);
  assert.equal(craterSlope(nw.x,nw.y,-1),0);
  assert.equal(routes.find(r=>r.dir==='nw').target,'base_of_tower');
  const objects=getHotspots(s);
  for(const stride of [.75,1.5,3]){
    let {x,y}=nw;
    while(x<168){
      const dy=craterSlope(x,y,1),step=stride/Math.hypot(1,dy);
      const next={x:x+step,y:y+step*dy};
      assert.ok(isSegmentWalkable(scene,[x,y],[next.x,next.y]));
      assert.ok(!routes.some(r=>approachingExit(r,{x,y},next)));
      x=next.x;y=next.y;
    }
    assert.equal(nearbyTarget(objects,{x,y,face:'right'}).id,'shallow_crater:crater');
  }
  for(const [x,y,id] of [[165,117,'crater'],[112,39,'tower']]){
    const o=pointerTarget(objects,{x,y},{padding:10});
    assert.equal(o.id,'shallow_crater:'+id);
    for(const arrival of Object.values(scene.sourceArrivals))
      assert.deepEqual(findPath(scene,arrival,o).at(-1),[o.x,o.y]);
  }
});

test('搜寻后返回公路，物品、分数、来路不变；找不到的物件不耗时',async()=>{
  const {engine,act,s}=await arrive(),before=engine.serialize().state;
  assert.match(await act('examine crater'),/obliterated all evidence/);
  const [search,under]=craterChoices(s,'examine crater');
  for(const input of [search.command,'look in depression','enter crater','搜寻浅坑']){
    const turn=s.turns;
    assert.match(await act(input),/scorched rubble.*return to the paved road/);
    assert.equal(s.turns,turn+1);assert.equal(s.room,'shallow_crater');
  }
  assert.match(await act(under.command),/under the depression/);
  for(const item of ['rubble','sand','lines','southeast road','northwest road'])
    assert.match(await act('examine '+item),/can't see/);
  assert.equal(s.turns,247);
  assert.deepEqual(engine.serialize().state.itemLoc,before.itemLoc);
  assert.equal(s.score,before.score);
  assert.equal(s.cnt('tower_exposure'),3);
  await engine.deserialize(engine.serialize());
  assert.equal(engine.state.turns,247);
  await act('nw');assert.equal(engine.state.room,'base_of_tower');
  assert.equal(engine.state.turns,267);
  assert.equal(parseCrater(engine.state,'examine crater'),null);
  assert.deepEqual(craterChoices(engine.state,'look'),[]);
});

test('浅坑环顾和远望使用实际的西北来路，保留原版单查公路的方位差异',async()=>{
  const {act,s}=await arrive();
  assert.match(await act('look'),/northwest towards the tower/);
  const [nw,se]=craterChoices(s,'look');
  assert.match(await act(nw.command),/tower that way/);
  assert.match(await act(se.command),/paved road that way/);
  assert.match(await act('examine tower'),/gray finger/);
  assert.match(await act('examine road'),/northeast towards the tower/);
  assert.match(await act('look northeast'),/desert that way/);
  assert.equal(s.turns,247);
  await act('se');assert.equal(s.room,'nw_ranch');
  await act('nw');assert.equal(s.room,'shallow_crater');assert.equal(s.turns,287);
});

test('下坑搜寻的短动作只用于显示，人物从来处下坡并原路返回',()=>{
  const p=Object.freeze({x:170,y:160});
  assert.equal(craterSearchPose(p,-1),null);
  const start=craterSearchPose(p,0),low=craterSearchPose(p,.96),back=craterSearchPose(p,1.9599);
  assert.equal(start.offsetX,0);assert.equal(start.face,'up');
  assert.equal(low.action,'pickup');assert.equal(p.y+low.offsetY,122);
  assert.equal(back.face,'down');assert.ok(Math.hypot(back.offsetX,back.offsetY)<.05);
  assert.equal(craterSearchPose(p,2),null);
});
