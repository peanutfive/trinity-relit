import test from 'node:test';
import assert from 'node:assert/strict';
import {CAULDRON_MILK_SECONDS,drawCauldronMilk,drawMilkRipple} from '../cottage-coconut-milk-art.js';
import {PACIFIC_COCONUT_REGIONS} from '../pacific-art.js';
const plate={naturalWidth:1440,naturalHeight:864},atlas={};
function recorder(){
  const calls=[];
  const canvas=new Proxy({globalAlpha:1,createLinearGradient(){return {addColorStop(){}};}},
    {get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args])});
  return {calls,canvas};
}
const imageFor=path=>path.includes('cottage-v2')?plate:atlas;
test('插画先裁出当前锅沿，椰壳、握持的手与液滴都在同一个画框内',()=>{
  const {canvas,calls}=recorder();
  assert.ok(drawCauldronMilk(canvas,.55,imageFor));
  const images=calls.filter(a=>a[0]==='drawImage');
  assert.equal(images[0][1],plate);
  assert.equal(images[1][1],atlas);
  assert.deepEqual(images[1].slice(2,6),PACIFIC_COCONUT_REGIONS.whole.source);
  assert.ok(calls.findIndex(a=>a[0]==='clip')<calls.indexOf(images[0]));
  assert.ok(calls.slice(calls.indexOf(images[1])).some(a=>a[0]==='bezierCurveTo'));
  assert.equal(calls.filter(a=>a[0]==='save').length,calls.filter(a=>a[0]==='restore').length);
});
test('减少动态时画面固定，主锅只画波纹，演出结束或未触发时不残留',()=>{
  const early=recorder(),late=recorder(),result=recorder();
  drawCauldronMilk(early.canvas,.1,imageFor,true);drawCauldronMilk(late.canvas,.92,imageFor,true);
  assert.deepEqual(early.calls,late.calls);
  drawMilkRipple(result.canvas,.6);
  assert.ok(result.calls.some(a=>a[0]==='ellipse'&&a[1]===251&&a[2]===111));
  assert.ok(!result.calls.some(a=>a[0]==='drawImage'));
  for(const age of [-1,CAULDRON_MILK_SECONDS,Infinity]){
    const out=recorder();assert.equal(drawCauldronMilk(out.canvas,age,imageFor),false);
    drawMilkRipple(out.canvas,age);assert.deepEqual(out.calls,[]);
  }
});
