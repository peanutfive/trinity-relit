import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image=class{complete=true;naturalWidth=1536;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,ranchMotionRoom,drawRanchMotion}=await import('../ranch-art.js');
const {plungePose}=await import('../reservoir-plunge-motion.js');
const {RANCH_RESERVOIR_LAYOUT:layout}=await import('../ranch-reservoir-layout.js');
const {RANCH_WATER_LAYOUT}=await import('../ranch-water-layout.js');
const {isSegmentWalkable}=await import('../world.js');

const jump='jump in water';
const end=RANCH_WATER_LAYOUT.reservoir.sourceArrivals.edge_reservoir;
const snap=(room,player,turns=28)=>({room,chapter:'ranch',turns,itemLoc:{shroud:'worn'},
  visual:{effects:true,player:{...player}}});
function frame(m,seconds){
  const log=[],ctx=new Proxy({},{get:(_,key)=>(...args)=>log.push([key,...args]),set:()=>true});
  drawRanchMotion(ctx,m,seconds/m.duration);
  return log;
}
function checkLeg(room,leg){
  for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(layout[room],leg.path[i-1],leg.path[i]));
}
test('南岸每条来路都沿真实地面走到石阶，切近景后跨过平台再跳',()=>{
  const arrivals=Object.values(layout.south_reservoir.sourceArrivals).flatMap(p=>[p,...Object.values(p.byDirection??{})]);
  for(const start of [...arrivals,{x:235,y:132,face:'up'}]){
    const m=ranchMotion(snap('south_reservoir',start),snap('reservoir',end,29),jump);
    assert.equal(m.kind,'plunge');assert.deepEqual(m.shore.path[0],[start.x,start.y]);
    checkLeg('south_reservoir',m.shore);checkLeg('edge_reservoir',m.edge);
    assert.deepEqual(m.edge.path[0],[234,202]);assert.deepEqual(m.edge.path.at(-1),[236,129]);
    const stairs=plungePose(m,(m.shoreTime+m.stairCut)/2/m.duration);
    assert.equal(stairs.stage,'stairs');assert.equal(stairs.face,'up');assert.ok(stairs.y>104&&stairs.y<137);
    assert.equal(ranchMotionRoom(m,(m.stairCut-.002)/m.duration),'south_reservoir');
    assert.equal(ranchMotionRoom(m,(m.stairCut+.002)/m.duration),'edge_reservoir');
    assert.equal(ranchMotionRoom(m,(m.impact+.002)/m.duration),'reservoir');
    const final=plungePose(m,1);
    assert.deepEqual([final.x,final.y,final.face],[235,176,'up']);
  }
});
test('从池沿主动起跳只走眼前一段，不倒回远岸；真实腾空、入水、单人浮起',()=>{
  const start=layout.edge_reservoir.sourceArrivals.south_reservoir;
  const m=ranchMotion(snap('edge_reservoir',start),snap('reservoir',end,29),jump);
  assert.equal(m.shore,null);assert.equal(m.stairCut,0);
  assert.deepEqual(m.edge.path[0],[start.x,start.y]);
  const push=plungePose(m,(m.takeoff-.08)/m.duration),air=plungePose(m,(m.takeoff+.28)/m.duration);
  assert.equal(push.stage,'push');assert.equal(air.stage,'leap');assert.ok(air.waterY-air.y>19);
  assert.equal(ranchMotionRoom(m,(m.impact-.01)/m.duration),'edge_reservoir');
  assert.equal(ranchMotionRoom(m,(m.impact+.01)/m.duration),'reservoir');
  const atlas=log=>log.filter(([name])=>name==='drawImage');
  const contact=frame(m,m.impact-.018);
  assert.ok(contact.some(([name])=>name==='clip'));
  assert.equal(atlas(contact).length,1);
  for(const time of [m.takeoff-.10,m.takeoff+.28,m.impact+.60,m.duration]){
    const actor=atlas(frame(m,time));assert.equal(actor.length,1);
    assert.ok(actor[0][1].url.endsWith('cemetery-hero-shroud-v1.png'));
  }
  const entry=frame(m,m.impact+.05);
  assert.equal(atlas(entry).length,0);
  assert.ok(entry.some(([name])=>name==='ellipse'));
  assert.ok(entry.some(([name])=>name==='fillRect'));
});
test('需要真实耗时入水，关动效、读档、普通进出岸沿都保持原状',()=>{
  const before=snap('south_reservoir',{x:214,y:155,face:'up'}),after=snap('reservoir',end,29);
  assert.equal(ranchMotion(before,after,'examine reservoir'),null);
  assert.equal(ranchMotion(before,{...after,turns:28},jump),null);
  assert.equal(ranchMotion(before,{...after,room:'edge_reservoir'},jump),null);
  assert.equal(ranchMotion(after,after,jump),null);
  after.visual.effects=false;assert.equal(ranchMotion(before,after,jump),null);
});
