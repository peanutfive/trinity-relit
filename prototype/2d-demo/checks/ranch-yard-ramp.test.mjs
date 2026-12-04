import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1619;naturalHeight=971;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {isSegmentWalkable}=await import('../world.js');
const {SCENES}=await import('../scene-manifest.js');
const state=(room,[x,y],effects=true)=>({room,chapter:'ranch',turns:9,itemLoc:{shroud:'worn'},
  visual:{effects,player:{x,y,walk:1.2}}});
function frame(m,t){
  const log=[],ctx=new Proxy({},{get:(_,k)=>(...args)=>log.push([k,...args]),
    set:(_,k,v)=>{log.push([k,v]);return true;}});
  drawRanchMotion(ctx,m,t);return log;
}

for(const [direction,from,start,to,end,faceRow] of [
  ['上坡','front_yard',[151,117],'front_deck',[267,125],2],['下坡','front_deck',[370,146],'front_yard',[183,124],3],
]){
  test(direction+'沿两张绘景实有通路，从当前脚点走到对应来向落点并保留裹尸布',()=>{
    const before=state(from,start),after=state(to,end);
    const m=ranchMotion(before,after,'go');
    assert.equal(m.duration,2.1);assert.equal(m.kind,'yard_ramp');
    assert.deepEqual(m.first.path[0],start);assert.deepEqual(m.last.path.at(-1),end);
    for(const [leg,room] of [[m.first,from],[m.last,to]]){
      for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(SCENES[room],leg.path[i-1],leg.path[i]));
    }
    assert.equal(ranchMotionRoom(m,.49),from);assert.equal(ranchMotionRoom(m,.50),to);
    const source=frame(m,0),destination=frame(m,1);
    assert.deepEqual(source.find(c=>c[0]==='translate').slice(1),start);
    assert.deepEqual(destination.find(c=>c[0]==='translate').slice(1),end);
    for(const t of [0,.25,.5,.78,1]){
      const actor=frame(m,t).find(c=>c[0]==='drawImage');
      assert.ok(actor[1].url.endsWith('cemetery-hero-shroud-v1.png'));
      assert.equal(actor[3],faceRow*256);
    }
    assert.equal(ranchMotion(before,state(to,end,false),'go'),null);
    assert.equal(ranchMotion(before,before,'examine ramp'),null);
  });
}
test('前院额外观景沿用同一镜框，正确使用调用者给出的图片中心和光学倍率',()=>{
  const before=state('front_yard',[202,92]),after=state('front_yard',[202,92],false);
  after.itemLoc.binoculars='worn';after.turns++;
  const m=ranchMotion(before,after,'look at house through binoculars');
  assert.ok(m.plateURL.endsWith('ranch-perimeter-front_yard-v1.png'));
  const [x,y]=m.focusAt;
  const log=frame({...m,zoom:4.4},0);
  assert.ok(log.some(c=>c[0]==='scale'&&c[1]===4.4&&c[2]===4.4));
  const plate=log.find(c=>c[0]==='drawImage');
  assert.ok(plate[1].url.endsWith('ranch-perimeter-front_yard-v1.png'));
  assert.deepEqual(plate.slice(2),[-x,-y,480,288]);
});
