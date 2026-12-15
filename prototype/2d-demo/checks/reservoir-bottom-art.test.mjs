import test from 'node:test';
import assert from 'node:assert/strict';
import {drawBottomVisibility} from '../ranch-art.js';

function frame(lit,time,light=null,lantern=false){
  const log=[];
  const ctx=new Proxy({},{
    get(_,key){
      return (...args)=>{
        log.push([key,...args]);
        if(key==='createRadialGradient')return {addColorStop:(at,color)=>log.push(['stop',at,color])};
      };
    },
  });
  drawBottomVisibility(ctx,{x:244,y:177},lit,light,lantern,time);
  return log;
}

test('无光时整幅池底保持遮蔽，动画时钟和地上物件都不会露出可见痕迹',()=>{
  for(const t of [0,.55,4])assert.deepEqual(frame(false,t,{x:300,y:86}),[['fillRect',0,0,480,288]]);
});

test('上方的波纹、气泡和池底的泥沙都在同一盏灯的明暗遮罩下面',()=>{
  const still=frame(true,0);
  assert.deepEqual(still,frame(true,undefined));
  assert.notDeepEqual(still,frame(true,1.9));
  const bubbles=still.filter(c=>c[0]==='ellipse');
  assert.equal(bubbles.length,3);
  assert.ok(bubbles.every(([,x,y])=>Math.abs(x-300)<=5&&Math.abs(y-86)<=15));
  const grains=still.filter(c=>c[0]==='fillRect'&&c[3]===1.1);
  assert.equal(grains.length,13);
  assert.ok(grains.every(([,x,y])=>Math.abs(x-265)<14&&Math.abs(y-222)<5));
  for(const [at,lantern] of [[{x:300,y:86},true],[{x:265,y:222},false]]){
    const log=frame(true,0,at,lantern);
    assert.deepEqual(log.filter(c=>c[0]==='createRadialGradient').at(-1),
      ['createRadialGradient',at.x,at.y,10,at.x,at.y,136]);
    assert.deepEqual(log.at(-1),['fillRect',0,0,480,288]);
  }
});
