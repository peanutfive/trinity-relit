import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1536;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {reservoirStairPose}=await import('../reservoir-stair-motion.js');
const {RANCH_RESERVOIR_LAYOUT:ranch}=await import('../ranch-reservoir-layout.js');
const {RANCH_WATER_LAYOUT:water}=await import('../ranch-water-layout.js');
const {isSegmentWalkable}=await import('../world.js');
const scenes={...ranch,...water};
const snap=(room,player,turns)=>({room,chapter:'ranch',turns,itemLoc:{shroud:'worn'},visual:{player,effects:true}});
function frame(m,t){
  const calls=[],ctx=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args]),set:()=>true});
  drawRanchMotion(ctx,m,t);return calls;
}
function verifyLeg(room,leg){
  for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(scenes[room],leg.path[i-1],leg.path[i]));
}
for(const [from,to,command,mode,face,tread] of [
  ['south_reservoir','edge_reservoir','u','up','up',{x:235,y:132}],
  ['edge_reservoir','south_reservoir','d','down','down',{x:234,y:205}],
]){
  test(mode+' 从房间各来路或已踩上的踏步起走，逐级升降，抵达既有入口',()=>{
    const end=scenes[to].sourceArrivals[from];
    for(const start of [...Object.values(scenes[from].sourceArrivals),tread]){
      const m=ranchMotion(snap(from,start,8),snap(to,end,9),command);
      assert.equal(m.kind,'stairs');assert.equal(m.mode,mode);verifyLeg(from,m.first);verifyLeg(to,m.last);
      const a=reservoirStairPose(m,0),b=reservoirStairPose(m,1);
      assert.deepEqual([a.x,a.y],[start.x,start.y]);
      assert.deepEqual([b.x,b.y,b.face],[end.x,end.y,end.face]);
      const treadPose=f=>reservoirStairPose(m,(m.approachTime+m.actionTime*f)/m.duration);
      const p=treadPose(.25),q=treadPose(.75);
      assert.equal(p.stage,'steps');assert.equal(p.face,face);assert.equal(p.x,q.x);
      assert.ok(mode==='up'?p.y>q.y:p.y<q.y);
      assert.equal(ranchMotionRoom(m,(m.cut-.02)/m.duration),from);
      assert.equal(ranchMotionRoom(m,(m.cut+.02)/m.duration),to);
      const actors=frame(m,(m.cut-.16)/m.duration).filter(([name])=>name==='drawImage');
      assert.equal(actors.length,1);assert.ok(actors[0][1].url.endsWith('cemetery-hero-shroud-v1.png'));
    }
  });
}
test('普通入水扶池沿降入水线并从踏台向外游，无跳跃或飞溅',()=>{
  const start={x:252,y:182,face:'up'},end=water.reservoir.sourceArrivals.edge_reservoir;
  const before=snap('edge_reservoir',start,17),after=snap('reservoir',end,18);
  const m=ranchMotion(before,after,'n');
  assert.equal(m.mode,'enter');verifyLeg('edge_reservoir',m.first);
  const hand=t=>reservoirStairPose(m,(m.approachTime+t*m.actionTime)/m.duration);
  assert.equal(hand(.48).stage,'lower');assert.ok(hand(.9).y>hand(.48).y);
  for(const t of [(m.cut-.23)/m.duration,(m.cut+.13)/m.duration]){
    const calls=frame(m,t);
    assert.equal(calls.filter(([name])=>name==='drawImage').length,1);
    assert.ok(calls.some(([name])=>name==='clip'));
    assert.ok(!calls.some(([name])=>name==='fillRect'));
  }
  const swim=reservoirStairPose(m,(m.cut+.02)/m.duration),finish=reservoirStairPose(m,1);
  assert.equal(swim.room,'reservoir');assert.ok(swim.y>200);
  assert.deepEqual([finish.x,finish.y],[235,176]);
  assert.equal(ranchMotion(before,after,'jump in water').kind,'plunge');
  assert.equal(ranchMotion(after,snap('underwater',end,19),'d').kind,'swim');
  assert.equal(ranchMotion(after,snap('edge_reservoir',start,19),'s').kind,'swim');
});
test('关动效、读档或未跨场的命令不会播放石阶动作',()=>{
  const before=snap('edge_reservoir',{x:234,y:201},8);
  const after=snap('south_reservoir',ranch.south_reservoir.sourceArrivals.edge_reservoir,9);
  assert.equal(ranchMotion(before,before,'look down'),null);
  assert.equal(ranchMotion(before,{...after,turns:8},'s'),null);
  after.visual.effects=false;assert.equal(ranchMotion(before,after,'s'),null);
});
