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
  for(const [light,lantern] of [[null,true],[{x:265,y:222},false]]){
    const at=light??{x:244,y:177};
    const log=frame(true,0,light,lantern);
    assert.deepEqual(log.filter(c=>c[0]==='createRadialGradient').at(-1),
      ['createRadialGradient',at.x,at.y,10,at.x,at.y,136]);
    assert.deepEqual(log.at(-1),['fillRect',0,0,480,288]);
  }
});

test('灯沉在左侧时，潜水者和镜筒都落在亮区；耗尽后不留光圈',()=>{
  for(const at of [{x:110,y:199},{x:300,y:86}]){
    const log=frame(true,0,at,true),i=log.findLastIndex(c=>c[0]==='createRadialGradient');
    const [,x,y]=log[i-2],sy=log[i-1][2];
    assert.deepEqual(log[i-2],['translate',at.x,at.y-8]);
    assert.equal(log[i-1][0],'scale');
    const [,ox,oy,r0,dx,dy,r1]=log[i];
    assert.equal(ox,0);assert.equal(oy,0);
    // Check that both positions are inside the 65% light stop.
    for(const [px,py] of [[320,161],[332,142]]){
      assert.ok(Math.hypot(px-x-.65*dx,(py-y)/sy-.65*dy)<r0+.65*(r1-r0));
    }
    assert.ok(log.some(c=>c[0]==='stop'&&c[1]===.65&&parseInt(c[2].slice(-2),16)<=64));
    assert.deepEqual(log.slice(-2),[['fillRect',-x,-y/sy,480,288/sy],['restore']]);
    assert.deepEqual(frame(false,0,at,true),[['fillRect',0,0,480,288]]);
  }
});
