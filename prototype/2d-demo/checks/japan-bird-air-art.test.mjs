import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1440;set src(value){this.url=value;this.onload?.();}};
const {drawJapanBirdAir,drawJapanBirdTakeoff,JAPAN_BIRD_AIR_DOOR}=await import('../japan-bird-air-art.js');
function canvas(){
  const log=[];
  const c=new Proxy({globalAlpha:1,createLinearGradient:()=>({addColorStop(){}})},{
    get:(o,k)=>k in o?o[k]:(...args)=>log.push([k,...args]),
  });
  return {c,log};
}
const stamps=log=>log.filter(call=>call[0]==='drawImage');
test('巨鸟从已经长大的实际存放位置载人起飞，截到第一帧时就是成鸟和坐姿旅人',()=>{
  const {c,log}=canvas(),ground={url:'ground'};
  assert.equal(drawJapanBirdTakeoff(c,0,ground,true,{x:187,y:174}),true);
  assert.ok(log.some(call=>call[0]==='translate' && call[1]===187 && call[2]===174));
  const [plate,bird,rider]=stamps(log);
  assert.equal(plate[1],ground);
  assert.equal(bird[2],580);
  assert.ok(bird[8]>=55);
  assert.ok(rider[1].url.endsWith('river-ending-traveller-v1.webp'));
  assert.equal(rider[2],568);
  assert.ok(!log.some(c=>c[0]==='ellipse'));
});
test('高空白门命中位置保持稳定，鸟翼可以上下拍动；减少动态时停在同一画面',()=>{
  const shot=(t,fx)=>{const {c,log}=canvas();drawJapanBirdAir(c,t,fx);return log;};
  const a=shot(0,true),b=shot(.2,true),s=JAPAN_BIRD_AIR_DOOR.pointerShape;
  assert.ok(a.some(c=>c[0]==='translate' && c[1]===s.x && c[2]===s.y+21));
  assert.ok(b.some(c=>c[0]==='translate' && c[1]===s.x && c[2]===s.y+21));
  assert.deepEqual([s.rx,s.ry],[14,24]);
  assert.ok(stamps(a).some(c=>c[2]===580));assert.ok(stamps(b).some(c=>c[2]===1132));
  assert.deepEqual(shot(0,false),shot(7,false));
});
test('升高后操场底图淡出；两秒期满、无动效或未开始时及时交回空中场景',()=>{
  const {c,log}=canvas(),ground={url:'ground'};
  assert.equal(drawJapanBirdTakeoff(c,1.92,ground,true),true);
  assert.ok(!stamps(log).some(c=>c[1]===ground));
  assert.ok(stamps(log).some(c=>c[2]===953));
  for(const t of [-1,2,Infinity])assert.equal(drawJapanBirdTakeoff(c,t,ground,true),false);
  assert.equal(drawJapanBirdTakeoff(c,0,ground,false),false);
});
