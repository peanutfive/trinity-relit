import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativeDirector} from '../narrative.js';
import {gardenFrameObjects,sampleCanopyImpact,sampleRunaway,gardenDoorWash} from '../garden-cinematic.js';

const hook={x:325,y:120},ground={x:264,y:210},hand={x:240,y:195};
const shot=t=>sampleCanopyImpact(t,hand,hook,ground);

test('足球碰到伞旁才摇枝，伞随后自由落下，收拢的把手和地面道具对齐',()=>{
  const initial=shot(0).umbrella;
  assert.deepEqual(shot(.42).umbrella,initial);
  assert.equal(shot(.42).contact,false);
  assert.deepEqual(shot(.43).ball,shot(1).ball);
  assert.equal(shot(.48).contact,true);
  assert.equal(shot(.48).falling,false);
  assert.ok(shot(.48).umbrella.rotation>.1);
  assert.equal(shot(.55).falling,true);
  assert.equal(shot(.7).landed,false);
  const last=shot(1);
  assert.ok(last.landed);
  assert.equal(last.umbrella.openness,0);
  assert.equal(last.umbrella.x,ground.x);
  assert.equal(last.umbrella.y+22,ground.y);
});

test('同一辆婴儿车从原位起步、出画、进入湖畔近道，直到碰撞前仍保持速度',()=>{
  const start={x:240,y:195},wreck={x:175,y:232};
  const sample=t=>sampleRunaway(t,start,wreck);
  assert.deepEqual([sample(0).x,sample(0).y],[start.x,start.y]);
  assert.equal(sample(.48).room,'lancaster_walk');
  assert.ok(sample(.48).x>480);
  assert.equal(sample(.49).room,'long_water');
  assert.ok(sample(.49).y>288);
  assert.ok(sample(.80).x-sample(.79).x>2);
  assert.equal(sample(.80).rolling,true);
  assert.equal(sample(.81).rolling,false);
  assert.deepEqual([sample(.81).x,sample(.81).y],[sample(1).x,sample(1).y]);
  const before={room:'lancaster_walk',flags:['pram_at_walk','in_pram'],visual:{hotspots:[{kind:'pram',...start}]}};
  const after={room:'long_water',flags:['pram_broken'],visual:{hotspots:[{kind:'pram',...wreck}]}};
  const dir=createNarrativeDirector();
  dir.onCommand(before,after,'open umbrella');
  assert.equal(dir.getState().sceneRoom,'lancaster_walk');
  dir.update(dir.getState().duration*.65);
  assert.equal(dir.getState().sceneRoom,'long_water');
  dir.skip();
  assert.equal(dir.getState().hidePlayer,false);
});

test('天际威胁只在已看见后持续到涉水期，穿门褪色末帧可直接保持',()=>{
  const director=createNarrativeDirector();
  const wading={room:'wading',flags:['missile_visible']};
  assert.equal(director.getState({...wading,flags:[]}).persistentActors.length,0);
  const [distant]=director.getState(wading).persistentActors;
  assert.equal(distant.kind,'missile');
  assert.equal(distant.visualOnly,true);
  assert.deepEqual(distant.actions,[]);
  assert.equal(gardenDoorWash(.2),0);
  assert.ok(gardenDoorWash(.7)>.5);
  assert.equal(gardenDoorWash(.92),1);
  assert.equal(gardenDoorWash(1),1);
});

test('小路上被风拖回原处独立于坐车撞停；重复一回合只演一次',()=>{
  const director=createNarrativeDirector();
  const before={room:'lancaster_walk',turns:21,flags:['wind_changed']};
  const after={...before,turns:22};
  assert.deepEqual(director.onCommand(before,after,'open umbrella'),['lawn_rebuff']);
  assert.equal(director.getState().hidePlayer,true);
  assert.equal(director.getState().duration,2.25);
  director.skip();
  assert.deepEqual(director.onCommand(before,after,'open umbrella'),[]);
  assert.deepEqual(director.onCommand(before,{...before,turns:23},'wait'),[]);
});

test('撞车前湖岸不提前出现散落物，碰撞或跳过后立即可见',()=>{
  const props=[{id:'item:small_coin'},{id:'item:gnomon'},{id:'long_water:statue'}];
  const story={runaway:sampleRunaway(.7,{x:240,y:195},{x:175,y:232})};
  assert.deepEqual(gardenFrameObjects(props,story,'long_water'),[props[2]]);
  assert.equal(gardenFrameObjects(props,story,'lancaster_walk'),props);
  story.runaway=sampleRunaway(.81,{x:240,y:195},{x:175,y:232});
  assert.equal(gardenFrameObjects(props,story,'long_water'),props);
  assert.equal(gardenFrameObjects(props,{},'long_water'),props);
});
