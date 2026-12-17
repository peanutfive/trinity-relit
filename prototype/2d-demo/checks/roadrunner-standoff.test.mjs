import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {standoffMotion,sampleStandoff} from '../roadrunner-standoff.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {isSegmentWalkable} from '../world.js';
import {createNarrativeDirector} from '../narrative.js';

const room='assembly_room',beak='roadrunner_beak';
async function approach(commands,cargo){
  const e=createPrologueSession();
  await e.transitionChapter({to:'ranch',roomCandidates:['front_yard']});
  const s=e.state;
  if(cargo!=='absent'){
    s.setFlag('roadrunner_entered_white_door');s.setFlag('roadrunner_at_your_side');
    if(cargo)s.moveItem(cargo,beak);
  }
  for(const cmd of ['w','open left door','open right door',...commands])await e.processInput(cmd);
  return e;
}
async function enter(e,cmd){
  const lines=[];e.ui.text=t=>lines.push(t);
  const before=e.state.serialize();
  await e.processInput(cmd);
  const scene=activeSceneLayout(room,e.state);
  assert.equal(e.state.room,room);assert.equal(e.state.turns,before.turns+1);
  assert.equal(roadrunnerView(e.state).visible,false);
  assert.equal(lines.filter(t=>t.includes('about to strike')).length,1);
  assert.match(lines.at(-1),/about to strike/);
  return {scene,before,motion:standoffMotion(before,e.state,scene),lines};
}
for(const [origin,commands,dir,cargo] of [
  ['nw_room',['sw','w','n'],'e','ruby'],['se_room',['sw'],'n','bandage'],['front_deck',[],'nw','dead_lemming'],
]){
  test(origin+' 走鹃沿来路进退，先停住，再两次腾跃，不复制喙中物，跳过和读档不重新触发',async()=>{
    const e=await approach(commands,cargo);
    assert.equal(e.state.room,origin);
    const {motion:m,lines,before,scene}=await enter(e,dir);
    assert.match(lines.at(-2),/trots into the room and freezes/);
    assert.equal(m.repeat,false);
    for(const leg of m.legs)assert.ok(isSegmentWalkable(scene,leg.from,leg.to));
    assert.deepEqual(m.legs[0].from,m.legs.at(-1).to);
    assert.equal(sampleStandoff(m,1.3).bird.pose,'gesture');
    assert.ok(sampleStandoff(m,2.1).bird.lift>15);
    for(let t=0;t<m.duration;t+=.025){
      const f=sampleStandoff(m,t);
      assert.equal(f.bird.beakItem,cargo);
      assert.ok(f.bird.opacity>=0&&f.bird.opacity<=1);
    }
    assert.equal(sampleStandoff(m,m.duration).bird,null);
    for(const key of ['reducedMotion','skip'])assert.ok(sampleStandoff({...m,[key]:true},0).done);
    const saved=e.serialize(),d=createNarrativeDirector();
    d.onCommand(before,e.state.serialize(),dir,m);
    assert.equal(d.getState().currentEvent,'companion_standoff');
    d.update(1.3);assert.equal(d.getState().groundActors.filter(o=>o.kind==='companion_bird').length,1);
    d.skip();assert.equal(d.getState().busy,false);
    await e.deserialize(saved);
    assert.equal(e.state.turns,before.turns+1);assert.equal(e.state.itemAt(cargo),beak);
    await e.processInput('w');assert.equal(e.state.room,'nw_room');
    assert.ok(roadrunnerView(e.state).visible);
    const again=await enter(e,'e');
    assert.ok(again.motion.repeat);assert.ok(again.motion.duration<m.duration);
    assert.ok(again.motion.legs.every(l=>!l.height));assert.match(again.lines.at(-2),/sees the rattlesnake again/);
    await e.processInput('s');assert.equal(e.state.room,'se_room');
    assert.ok(roadrunnerView(e.state).visible);assert.equal(e.state.itemAt(cargo),beak);
    assert.ok(!e.state.hasFlag('ranch_snake_bitten'));
  });
}
test('没有随行的走鹃时只出现蛇的警告，绷带与其他物品不凭空出现',async()=>{
  const e=await approach(['sw','w','n'],'absent');
  const {lines,motion}=await enter(e,'e');
  assert.equal(motion,null);assert.doesNotMatch(lines.join(' '),/roadrunner/);
  assert.ok(!e.state.hasFlag('runner_faced_snake'));
});
