import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1536;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {wallArrival,wallVaultPose}=await import('../ranch-wall-motion.js');
const {SCENES}=await import('../scene-manifest.js');
const {isBlocked,isSegmentWalkable}=await import('../world.js');

const alternate={sw_yard:'sw_ranch',sw_ranch:'sw_yard',se_yard:'se_ranch',se_ranch:'se_yard'};
const caps={sw_yard:[265,217],sw_ranch:[311,116],se_yard:[241,226],se_ranch:[77,115]};
function snap(room,player,turns){
  return {room,chapter:'ranch',turns,itemLoc:{shroud:'worn'},flags:[],
    visual:{effects:true,player:{...player,walk:.7}}};
}
function frame(m,t){
  const calls=[],ctx=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args]),set:()=>true});
  drawRanchMotion(ctx,m,t);return calls;
}
for(const [room,other] of Object.entries(alternate)){
  test(room+' 从实际脚点走向墙根，在墙顶固定手掌换面，最后站回另一侧可走地面',()=>{
    const scene=SCENES[room],arrival=wallArrival(other),departure=scene.sourceArrivals[other];
    const before=snap(room,departure,80),after=snap(other,arrival,81);
    const m=ranchMotion(before,after,'jump over wall');
    assert.equal(m.kind,'wall_vault');
    assert.equal(m.shrouded,true);
    assert.equal(arrival.entrance,null);
    assert.equal(isBlocked(SCENES[other],arrival.x,arrival.y),false);
    assert.deepEqual(wallVaultPose(m,0).foot,[departure.x,departure.y]);
    assert.deepEqual(wallVaultPose(m,1).foot,[arrival.x,arrival.y]);
    assert.equal(wallVaultPose(m,1).face,arrival.face);
    for(let i=1;i<m.first.path.length-1;i++)assert.ok(isSegmentWalkable(scene,m.first.path[i-1],m.first.path[i]));
    for(const time of [m.first.time+.35,m.first.time+.55+.14]){
      const t=time/m.duration,p=wallVaultPose(m,t),[x,y]=p.foot;
      assert.equal(p.room,ranchMotionRoom(m,t));
      assert.equal(p.stage,'brace');assert.equal(p.vault,1);
      // Rotate the local palm from the crouching atlas frame back to world space.
      const cos=Math.cos(p.angle),sin=Math.sin(p.angle),cap=caps[p.room];
      assert.ok(Math.hypot(x+11*cos+3*sin-cap[0],y+11*sin-3*cos-cap[1])<.001);
      const calls=frame(m,t),actor=calls.find(([name])=>name==='drawImage');
      assert.ok(actor[1].url.endsWith('cemetery-hero-shroud-v1.png'));assert.equal(actor[2],5*256);
      assert.ok(calls.some(([name])=>name==='ellipse'));
      assert.equal(calls.some(([name])=>name==='clip'),p.room.endsWith('_yard'));
    }
    assert.equal(ranchMotionRoom(m,m.cut-.001),room);assert.equal(ranchMotionRoom(m,m.cut+.001),other);
    assert.equal(ranchMotion(before,after,'open iron gate'),null);
    assert.equal(ranchMotion(before,before,'jump over wall'),null);
    after.visual.effects=false;
    assert.equal(ranchMotion(before,after,'jump over wall'),null);
  });
}
test('只有真实的同一段石墙两侧可以播放翻墙，不匹配的目的地仍走普通入口',()=>{
  assert.equal(wallArrival('hallway'),null);
  assert.equal(ranchMotion(snap('sw_yard',wallArrival('sw_yard'),1),snap('se_ranch',wallArrival('se_ranch'),2),'jump over wall'),null);
});
