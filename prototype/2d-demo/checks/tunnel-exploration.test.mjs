import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {tunnelClue,fissureFeedback,fissureScene,fissurePages} from '../tunnel-exploration.js';
import {inspectDial} from '../dial-inspection.js';
import {thresholdMark,shadowLandmark,wabeClue} from '../wabe-exploration.js';
import {lockPortalShadow} from './vertex-install-fixture.mjs';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {SCENES} from '../scene-manifest.js';

async function session(chapter,room){
  const e=createPrologueSession(),lines=[];
  e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:chapter,roomCandidates:[room]});
  async function play(...actions){
    for(const action of actions){
      lines.length=0;await e.processInput(action);
      assert.equal(e.state.dead,false,action);
    }
    return lines.join('\n').split(/\n+/).filter(Boolean);
  }
  return {e,s:e.state,play};
}

function save(e){
  const room=e.state.room,[x,y]=SCENES[room].spawn;
  return makeVisualSave(e,{room,x,y,face:'up'});
}

test('拉杆停准即显现倒影，门前投影跟随真实刻度，穿门重试保留灯与光源',async()=>{
  const {e,s,play}=await session('wabe','vertex');
  assert.equal(inspectDial(s,'push lever'),null);
  s.take('gnomon');s.take('splinter');
  await lockPortalShadow(e,'third');
  const dial=inspectDial(s,'push lever'),before=s.serialize();
  assert.equal(dial.symbol,3);assert.ok(!dial.leverUp&&dial.centered);
  dial.selection=5;
  assert.equal(shadowLandmark(s),'ossuary');
  assert.deepEqual(s.serialize(),before);
  await play('d','w','w');
  assert.match(wabeClue(s,new Set()),/石阶/);
  const mushroom=()=>getHotspots(s).find(o=>o.kind==='mushroom_gate');
  assert.equal(thresholdMark(s,mushroom()),undefined);
  await play('n','n','n');
  assert.equal(s.room,'ossuary');assert.equal(thresholdMark(s,mushroom()),3);
  const departure=save(e);
  await play('in','w','w');
  const packet={...save(e),portalDeparture:departure};
  assert.deepEqual(parseVisualSave(packet).portalDeparture,departure);
  assert.ok(!parseVisualSave(save(e)).portalDeparture);
  const wrong=structuredClone(packet);
  wrong.portalDeparture.engine.state.flags.push('ossuary_door_spent');
  assert.throws(()=>parseVisualSave(wrong),/白门/);
  await play('e','e','e');
  assert.equal(s.room,'ossuary');assert.equal(thresholdMark(s,mushroom()),undefined);
  assert.throws(()=>parseVisualSave({...save(e),portalDeparture:departure}),/白门/);
});

test('移动、偏位、门已用过时都不会把其他房间照亮',async()=>{
  const {e,s,play}=await session('wabe','vertex');
  s.take('gnomon');await lockPortalShadow(e,'second');
  const door={kind:'mushroom_gate',visualOptions:{open:true}};
  assert.equal(shadowLandmark(s),'waterfall');
  await play('pull lever');
  assert.ok(inspectDial(s,'pull lever').leverUp);assert.equal(shadowLandmark(s),null);
  await play('wait','push lever');
  assert.ok(!inspectDial(s,'push lever').centered);assert.equal(shadowLandmark(s),null);
  await play('d','w','w');
  assert.equal(thresholdMark(s,door),undefined);
});

test('裂缝前用 F 试探提灯不会误关灯或消耗电量，木片才会掉进缝里',async()=>{
  const {s,play}=await session('underground','underground_3');
  s.take('splinter');await play('take lantern','turn on lantern','w','w');
  const gap=getHotspots(s).find(o=>o.kind==='ug_crevice');
  assert.ok(gap);
  const before=s.serialize(),decision=keyboardInteraction(s,gap,{heldItem:'lantern'});
  assert.equal(decision.type,'target');assert.ok(!decision.command);
  assert.match(fissureFeedback(s,'lantern',gap),/太宽/);
  assert.match(tunnelClue(s),/朽木/);
  assert.equal(fissureScene(s,'examine crevice','',null),'inspect');
  assert.deepEqual(s.serialize(),before);
  const wood=keyboardInteraction(s,gap,{heldItem:'splinter'});
  assert.equal(wood.command,'put splinter in crevice');
  await play(wood.command);
  assert.equal(s.itemAt('skink'),'underground_2');
  assert.match(tunnelClue(s),/东边/);
  await play('e','drop lantern','w');
  assert.match(tunnelClue(s),/鞋尖/);
});

test('两束光使石龙子折返。单语两页保留原文，双语顺序不变，黑暗不重播',async()=>{
  const {s,play}=await session('underground','underground_3');
  s.take('splinter');
  await play('take lantern','turn on lantern','w','drop lantern','w');
  const wood='put splinter in crevice',lines=await play(wood);
  const before=s.serialize();
  assert.deepEqual(fissurePages(lines,'both'),lines);
  for(const language of ['cn','en']){
    const monolingual=lines.filter(l=>/[\u3400-\u9fff]/.test(l)===(language==='cn'));
    const pages=fissurePages(monolingual,language);
    assert.equal(pages.length,2);
    assert.equal(pages.join('').replace(/\s/g,''),monolingual.join('').replace(/\s/g,''));
    assert.equal(fissureScene(s,wood,pages[0],'turn-back'),'wedge');
    assert.equal(fissureScene(s,wood,pages[1],'turn-back'),'recoil');
  }
  assert.deepEqual(s.serialize(),before);
  const dark=(await session('underground','underground_2')).s;
  assert.equal(fissureScene(dark,wood,lines[0],'turn-back'),null);
  assert.doesNotMatch(tunnelClue(dark),/石龙子|木片|窄缝/);
});

test('从西侧接近灯笼绕过圆筒，灯笼与东门之间仍能走通',async()=>{
  const {isBlocked,findPath,isSegmentWalkable}=await import('../world.js');
  const scene=SCENES.underground_3;
  for(const [x,y] of [[362,155],[341,143],[365,132],[327,161]])assert.ok(isBlocked(scene,x,y));
  const west={x:31,y:144},lamp={x:388,y:159},east={x:407,y:119};
  assert.equal(isSegmentWalkable(scene,west,lamp),false);
  for(const [from,to] of [[west,lamp],[lamp,east],[east,west]]){
    const path=findPath(scene,from,to);
    assert.ok(path.length);
    let prev=from;
    for(const p of path){
      assert.ok(isSegmentWalkable(scene,prev,p));
      prev=p;
    }
    assert.deepEqual(prev,[to.x,to.y]);
  }
});

test('中室关灯能摸索，带灯折返后石龙子从地上逃走，不从手中或缝底重生',async()=>{
  const {s,e,play}=await session('underground','underground_3');
  const {captureBeat,capturePose}=await import('../skink-capture-art.js');
  const {skinkMotion}=await import('../underground-skink-art.js');
  const {skinkCaptureView}=await import('../skink-capture.js');
  s.take('splinter');await play('w','w','put splinter in crevice','e');
  const dark=s.serialize(),decision=keyboardInteraction(s,null);
  assert.equal(decision.command,'look');
  await play(decision.command);
  assert.equal(s.turns,dark.turns);
  await play('e','take lantern','turn on lantern','w');
  assert.equal(skinkMotion(dark,s),'west');
  assert.equal(captureBeat(skinkCaptureView(dark),skinkCaptureView(s),s.room),null);
  await play('drop lantern');
  const before=skinkCaptureView(e.state);
  await play('w');
  const beat=captureBeat(before,skinkCaptureView(s),s.room);
  assert.equal(beat,'bend-back');
  assert.ok(capturePose(beat,0,{x:431,y:152}).x>280);
});
