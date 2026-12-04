import assert from 'node:assert/strict';
import test from 'node:test';
import {drawHoneyDip,honeyDipPose,HONEY_DIP_SECONDS} from '../cottage-honey-hand-art.js';

test('指尖伸入锅面后迅速抽回，蜜只在触锅之前可见',()=>{
  const reaching=honeyDipPose(.15,true),touching=honeyDipPose(.5,true),withdrawn=honeyDipPose(.8,true);
  assert.ok(reaching.y<55 && touching.y>55 && withdrawn.y<reaching.y);
  assert.ok(withdrawn.x>touching.x);
  assert.equal(reaching.gold,true);
  assert.equal(touching.gold,false);
  assert.equal(withdrawn.gold,false);
  assert.equal(honeyDipPose(.15,false).gold,false);
  assert.ok(touching.ripple>0 && touching.ripple<1);
});

test('特写裁取小屋原图，低动态保持同一手势，播完不再绘制',()=>{
  const plate={naturalWidth:1440,naturalHeight:864};
  const images=[];
  const c=new Proxy({
    createLinearGradient(){return {addColorStop(){}};},
    drawImage(...args){images.push(args);}
  },{get:(o,k)=>k in o?o[k]:()=>{}});
  assert.deepEqual(honeyDipPose(.03,true,true),honeyDipPose(1.15,true,true));
  for(const age of [-1,HONEY_DIP_SECONDS,Infinity])assert.equal(drawHoneyDip(c,age,true,()=>plate),false);
  assert.equal(drawHoneyDip(c,.4,true,()=>undefined),false);
  assert.equal(images.length,0);
  assert.ok(drawHoneyDip(c,.4,true,src=>src==='./assets/cottage-v2.webp'?plate:null));
  assert.deepEqual(images,[[plate,603,249,231,115.5,0,0,148,74]]);
});
