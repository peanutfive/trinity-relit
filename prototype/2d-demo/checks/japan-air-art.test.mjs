import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.Image=class{complete=true;naturalWidth=1440;naturalHeight=864;set src(value){this.url=value;this.onload?.();}};
const {drawJapanFall,drawJapanLanding}=await import('../japan-air-art.js');
function canvas(){
  const log=[],state={globalAlpha:1};
  const ctx=new Proxy(state,{
    get:(obj,key)=>key in obj?obj[key]:(...args)=>log.push([key,...args]),
    set:(obj,key,value)=>{log.push([key,value]);obj[key]=value;return true;},
  });
  return {ctx,log};
}
const stamps=log=>log.filter(c=>c[0]==='drawImage').map(c=>c[1].url);
const umbrellaCalls=log=>log.filter(c=>c[0]==='drawImage' && c[1].url?.includes('umbrella-motion'));

test('高空中白门缩远，人物扩大、受暖光照亮；关闭动效时定格相同且没有地面投影',()=>{
  const shot=(t,effects)=>{const {ctx,log}=canvas();drawJapanFall(ctx,t,effects);return log;};
  const early=shot(0,true),late=shot(3,true);
  assert.ok(early.find(c=>c[0]==='drawImage')[8]>late.find(c=>c[0]==='drawImage')[8]);
  assert.ok(stamps(late).some(url=>url.includes('traveller')));
  assert.ok(early.some(c=>c[0]==='scale' && c[1]===1.15));
  assert.ok(early.some(c=>c[0]==='filter' && c[1].includes('brightness(1.18)')));
  assert.ok(early.some(c=>c[0]==='shadowOffsetX' && c[1]<0));
  assert.ok(!late.some(c=>c[0]==='ellipse'));
  assert.deepEqual(shot(0,false),shot(4,false));
});
test('撑伞历经三种独立伞面，来自高空的画面淡出，落点露出沙堆并恢复常规绘制',()=>{
  const background={url:'high-air'};
  const shot=t=>{const {ctx,log}=canvas();assert.equal(drawJapanLanding(ctx,t,background,true),true);return log;};
  const first=shot(0),middle=shot(.15),spread=shot(.51),landed=shot(1.96);
  assert.equal(new Set([first,middle,spread].map(c=>umbrellaCalls(c)[0][2])).size,3);
  assert.equal(stamps(first)[0],background.url);
  assert.ok(!stamps(landed).includes(background.url));
  assert.ok(stamps(landed).some(url=>url.includes('hero-sprites')));
  const {ctx,log}=canvas();
  for(const t of [-.01,2,Infinity])assert.equal(drawJapanLanding(ctx,t,background,true),false);
  assert.equal(drawJapanLanding(ctx,.4,background,false),false);
  assert.equal(log.length,0);
});
