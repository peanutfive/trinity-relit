import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1536;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {wallArrival,wallVaultPose}=await import('../ranch-wall-motion.js');
const {SCENES}=await import('../scene-manifest.js');
const {isBlocked,isSegmentWalkable}=await import('../world.js');

const alternate={sw_yard:'sw_ranch',sw_ranch:'sw_yard',se_yard:'se_ranch',se_ranch:'se_yard',
  back_yard:'nw_ranch',nw_ranch:'back_yard',ne_yard:'ne_ranch',ne_ranch:'ne_yard',
  front_yard:'front_deck',front_deck:'front_yard'};
const caps={sw_yard:[265,217],sw_ranch:[311,116],se_yard:[241,226],se_ranch:[77,115],
  back_yard:[239,18],nw_ranch:[334,107],ne_yard:[285,27],ne_ranch:[158,118],
  front_yard:[149,191],front_deck:[351,111]};
const nearCourses=new Set(['sw_yard','se_yard','nw_ranch','ne_ranch']);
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
    const scene=SCENES[room],arrival=wallArrival(other),departure=room==='back_yard'?wallArrival(room):
      scene.sourceArrivals[other]??wallArrival(room);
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
      assert.ok(Math.hypot(x+p.scale*p.mirror*(11*cos+3*sin)-cap[0],y+p.scale*(11*sin-3*cos)-cap[1])<.001);
      const calls=frame(m,t),actor=calls.find(([name])=>name==='drawImage');
      assert.ok(actor[1].url.endsWith('cemetery-hero-shroud-v1.png'));assert.equal(actor[2],5*256);
      assert.ok(calls.some(([name])=>name==='ellipse'));
      assert.equal(calls.some(([name])=>name==='clip'),nearCourses.has(p.room));
    }
    assert.equal(ranchMotionRoom(m,m.cut-.001),room);assert.equal(ranchMotionRoom(m,m.cut+.001),other);
    if(room==='front_yard'||room==='front_deck')
      assert.equal(ranchMotion(before,after,room==='front_yard'?'west':'east').kind,'yard_ramp');
    else assert.equal(ranchMotion(before,after,'open iron gate'),null);
    assert.equal(ranchMotion(before,before,'jump over wall'),null);
    after.visual.effects=false;
    assert.equal(ranchMotion(before,after,'jump over wall'),null);
  });
}
test('从后院西侧石墙翻出时，脚步、手掌和影子都留在西墙一侧',()=>{
  const m=ranchMotion(snap('back_yard',{x:53,y:154,face:'left'},9),
    snap('nw_ranch',wallArrival('nw_ranch'),10),'jump over wall');
  assert.deepEqual(m.first.cap,[21,153]);
  assert.ok(m.first.path.every(([x,y])=>x<=53&&y>=145));
  const pose=wallVaultPose(m,(m.first.time+.35)/m.duration);
  assert.equal(pose.mirror,-1);
  assert.ok(pose.foot[0]>21&&pose.shadow[0]<53);
  assert.deepEqual(wallVaultPose(m,1).foot,[329,91]);
});
test('北墙远景按透视缩小撑墙姿势，留出帽沿所需的画面高度',()=>{
  const m=ranchMotion(snap('back_yard',wallArrival('back_yard'),9),
    snap('nw_ranch',wallArrival('nw_ranch'),10),'jump over wall');
  for(const time of [.30,.35,.40,.45,.50]){
    const p=wallVaultPose(m,(m.first.time+time)/m.duration);
    // In the rotated atlas frame the crown is up to 24 pixels above the hand.
    assert.ok(p.cap[1]-24*p.scale>=3);
  }
});
test('从石墙前最后几步按翻越，双脚直接走向起跳处，已站稳时可原地起跳',()=>{
  for(const [room,at,base] of [
    ['se_yard',[233,201],[229,217]],['sw_yard',[256,201],[253,208]],
    ['front_deck',[314,129],[333,125]],['back_yard',[234,54],[228,48]],
  ]){
    const scene=SCENES[room],other=alternate[room];
    const after=snap(other,wallArrival(other),11);
    const starts=isBlocked(scene,...base)?[at]:[at,base];
    for(const [x,y] of starts){
      assert.equal(isBlocked(scene,x,y),false);
      const m=ranchMotion(snap(room,{x,y,face:'up'},10),after,'jump over wall');
      assert.deepEqual(m.first.path[0],[x,y]);
      assert.deepEqual(m.first.path.at(-1),base);
      const distance=Math.hypot(base[0]-x,base[1]-y);
      assert.ok(m.first.length<=distance+1);
      const [px,py]=wallVaultPose(m,m.first.time/m.duration/2).foot;
      assert.ok(Math.abs(Math.hypot(px-base[0],py-base[1])-distance/2)<1);
      assert.deepEqual(wallVaultPose(m,1).foot,[after.visual.player.x,after.visual.player.y]);
    }
  }
  const nearby=snap('se_yard',{x:246,y:199,face:'up'},10);
  const m=ranchMotion(nearby,snap('se_ranch',wallArrival('se_ranch'),11),'jump over wall');
  assert.deepEqual(m.first.path.slice(-2),[[236,189],[229,217]]);
});
test('只有真实的同一段石墙两侧可以播放翻墙，不匹配的目的地仍走普通入口',()=>{
  assert.equal(wallArrival('hallway'),null);
  assert.equal(ranchMotion(snap('sw_yard',wallArrival('sw_yard'),1),snap('se_ranch',wallArrival('se_ranch'),2),'jump over wall'),null);
});
