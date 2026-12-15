import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1536;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {swimPose}=await import('../reservoir-swim-motion.js');
const {isSegmentWalkable}=await import('../world.js');
const {RANCH_RESERVOIR_LAYOUT}=await import('../ranch-reservoir-layout.js');
const {RANCH_WATER_LAYOUT}=await import('../ranch-water-layout.js');
function snap(room,x,y,turns,light){
  return {room,chapter:'ranch',turns,itemLoc:{shroud:'worn',splinter:light},flags:[],
    visual:{effects:true,player:{x,y,face:'left'}}};
}
function frame(m,t){
  const log=[],ctx=new Proxy({},{get:(_,key)=>(...args)=>log.push([key,...args]),set:()=>true});
  drawRanchMotion(ctx,m,t);return log;
}
const actors=log=>log.filter(([name])=>name==='drawImage');
for(const [from,to,command,mode] of [['reservoir','underwater','d','dive'],['underwater','reservoir','u','rise']]){
  test(mode+' 从真实脚点下潜或浮起，水底只有光源照到时可见单个泳者',()=>{
    for(const light of [undefined,'underwater','inventory']){
      const before=snap(from,284,156,17,light),after=snap(to,283,158,18,light);
      const m=ranchMotion(before,after,command);
      assert.equal(m.kind,'swim');assert.equal(m.mode,mode);
      assert.equal(ranchMotionRoom(m,.35/m.duration),from);
      assert.equal(ranchMotionRoom(m,1/m.duration),to);
      const bottom=(mode==='dive'?1:.35)/m.duration,water=(mode==='rise'?1:.35)/m.duration;
      const underneath=frame(m,bottom);
      assert.equal(actors(underneath).length,light?1:0);
      if(!light)assert.equal(underneath.some(([name])=>name==='ellipse'),false);
      assert.equal(actors(frame(m,water)).length,1);
      assert.equal(swimPose(m,bottom).x,mode==='dive'?283:284);
      const end=swimPose(m,1);assert.deepEqual([end.x,end.y],[283,158]);
    }
  });
}
test('水下镜头读取正在显示的那一侧的灯，提灯熄灭时不画角色或光点',()=>{
  const surface=snap('reservoir',261,141,31),bottom=snap('underwater',261,141,32);
  bottom.itemLoc.lantern='underwater';
  const render=()=>actors(frame(ranchMotion(surface,bottom,'d'),.8)).length;
  assert.equal(render(),0);bottom.flags=['lantern_on'];assert.equal(render(),1);
  surface.turns=33;
  const rise=ranchMotion(bottom,surface,'u');
  assert.equal(actors(frame(rise,.18)).length,1);
});
test('任何位置游到南边踏台，支撑时腿在岸壁后，只在踏台上站起并走到真正落点',()=>{
  const end=RANCH_RESERVOIR_LAYOUT.edge_reservoir.sourceArrivals.reservoir;
  for(const [x,y] of [[235,176],[40,35],[439,172],[170,201],[331,142],[325,205]]){
    const before=snap('reservoir',x,y,12),after=snap('edge_reservoir',end.x,end.y,13);
    after.visual.player.face=end.face;
    const m=ranchMotion(before,after,'s');assert.equal(m.mode,'shore');
    const start=swimPose(m,0);
    assert.deepEqual([start.x,start.y],[x,y]);assert.ok(m.shoreX>=143&&m.shoreX<=329);
    assert.ok(isSegmentWalkable(RANCH_WATER_LAYOUT.reservoir,[x,y],[m.shoreX,206]));
    assert.ok(isSegmentWalkable(RANCH_RESERVOIR_LAYOUT.edge_reservoir,m.dry,end));
    assert.equal(ranchMotionRoom(m,(m.cut-.01)/m.duration),'reservoir');
    assert.equal(ranchMotionRoom(m,(m.cut+.01)/m.duration),'edge_reservoir');
    const brace=frame(m,(m.cut+.27)/m.duration),actor=actors(brace);
    assert.equal(actor.length,1);assert.ok(actor[0][1].url.endsWith('cemetery-hero-shroud-v1.png'));
    assert.equal(actor[0][2],5*256);
    assert.ok(brace.some(([kind])=>kind==='clip'));
    const last=swimPose(m,1);assert.deepEqual([last.x,last.y,last.face],[237,158,'down']);
  }
});
test('只在已耗时的三种成功跨房移动演出，关闭效果直接抵达',()=>{
  const before=snap('reservoir',220,161,12),after=snap('underwater',220,161,13);
  assert.equal(ranchMotion(before,{...after,turns:12},'d'),null);
  assert.equal(ranchMotion(before,{...after,room:'reservoir'},'swim west'),null);
  after.visual.effects=false;assert.equal(ranchMotion(before,after,'d'),null);
});
