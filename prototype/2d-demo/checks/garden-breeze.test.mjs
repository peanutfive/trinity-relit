import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativeDirector} from '../narrative.js';
import {gardenWind,drawGardenBreeze} from '../garden-breeze.js';

const before={room:'broad_walk',flags:['ruby_visible']};
const changed={...before,flags:['ruby_snatched','wind_changed']};
function frame(room,state,story,time=1,effects=true){
  const roots=[],leaves=[];
  let root,depth=0;
  const c={
    save(){depth++;},restore(){depth--;},
    moveTo(x){root=x;},
    quadraticCurveTo(cx,cy,x){roots.push(x-root);},
    ellipse(x,y,rx){assert.ok(Number.isFinite(x+y)); if(rx===2.5)leaves.push({x,y});},
    stroke(){},fill(){},beginPath(){},fillRect(){},
  };
  drawGardenBreeze(c,room,state,story,time,effects);
  assert.equal(depth,0);
  return {roots,leaves};
}

test('走鹃夺走宝石后东风渐停、落叶沉下，随后西风吹向右方',()=>{
  const director=createNarrativeDirector();
  director.onCommand(before,changed,'take ruby');
  const shot=()=>frame('broad_walk',changed,director.getState());
  assert.equal(director.getState().currentEvent,'ruby_snatch');
  assert.equal(gardenWind(changed,director.getState()),-1);
  const start=shot();director.update(.1);
  assert.ok(shot().leaves[0].x<start.leaves[0].x);
  director.update(director.getState().duration-.1);
  assert.equal(director.getState().currentEvent,'wind_reversal');
  const span=director.getState().duration;
  for(let i=0;i<50;i++)director.update(span/100);
  assert.equal(gardenWind(changed,director.getState()),0);
  const still=shot();
  director.update(span*.07);
  assert.deepEqual(shot(),still);
  assert.ok(still.leaves[0].y>start.leaves[0].y);
  assert.equal(still.roots[0],0);
  director.update(span*.44);
  const end=shot();director.update(.1);
  assert.ok(shot().leaves[0].x>end.leaves[0].x);
  assert.ok(start.roots[0]<0&&end.roots[0]>0);
});

test('跳过事件、从存档进入花园都保持相同的风向，不需要再走一回合',()=>{
  const director=createNarrativeDirector();
  director.onCommand(before,changed,'take ruby');director.skip();
  assert.equal(gardenWind(changed,director.getState()),1);
  for(const room of ['broad_walk','round_pond','lancaster_gate','lancaster_walk']){
    const state={room,flags:new Set(changed.flags)};
    const restored=createNarrativeDirector(state);
    const first=frame(room,state,restored.getState(state));
    restored.update(.2);
    const second=frame(room,state,restored.getState(state));
    assert.ok(first.roots[0]>0);
    assert.ok(second.leaves[0].x>first.leaves[0].x);
    assert.deepEqual([...state.flags],changed.flags);
  }
});

test('关闭动态效果时保留静止花枝的方向，抵达湖边后不再飘叶',()=>{
  const a=frame('lancaster_gate',changed,{leafOffset:-90},2,false);
  const b=frame('lancaster_gate',changed,{leafOffset:119},45,false);
  assert.deepEqual(a,b);
  assert.ok(a.roots[0]>0);
  assert.deepEqual(a.leaves,[]);
  for(const room of ['long_water','wading','meadow']){
    assert.deepEqual(frame(room,changed,{}),{leaves:[],roots:[]});
  }
});
