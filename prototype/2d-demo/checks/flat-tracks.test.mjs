import assert from 'node:assert/strict';
import test from 'node:test';
import {createFlatTracks} from '../flat-tracks.js';

const sand='tower_northern_desert',hills='tower_eastern_foothills';
function canvas(){
  const calls=[],stack=[];
  const c={globalAlpha:1,fillStyle:'',
    save(){stack.push([this.globalAlpha,this.fillStyle]);},
    restore(){[this.globalAlpha,this.fillStyle]=stack.pop();},
    translate(...p){calls.push(['at',...p]);},rotate(a){calls.push(['angle',a]);},scale(...s){calls.push(['scale',...s]);},
    beginPath(){},moveTo(...p){calls.push(['move',...p]);},lineTo(){},closePath(){},
    fill(){calls.push(['fill',this.fillStyle,this.globalAlpha]);},fillRect(){},
  };
  return {c,calls};
}
function frame(tracks,{room=sand,time=0,player={x:240,y:180},dir=null,age=0,effects=true}={}){
  const {c,calls}=canvas();tracks.draw(c,room,time,player,dir,age,effects);
  assert.equal(c.globalAlpha,1,'画后还原调用者透明度');
  return calls;
}
function walk(tracks,room=sand,parts=20){
  for(let i=0;i<parts;i++)tracks.step(room,{x:100+i*46/parts,y:180},{x:100+(i+1)*46/parts,y:180});
}

test('只从实际移动距离生成交替鞋印，站定、拒行与渲染均不虚构脚步',()=>{
  const tracks=createFlatTracks();
  assert.deepEqual(frame(tracks,{dir:'n',age:4}),[]);
  for(let i=0;i<60;i++)tracks.step(sand,{x:100,y:180},{x:100,y:180});
  assert.deepEqual(frame(tracks),[]);
  walk(tracks);
  const a=frame(tracks),centers=a.filter(v=>v[0]==='at');
  assert.equal(centers.length,10);
  assert.ok(centers.every((v,i)=>Math.abs(v[1]-(104.6+i*4.6))<.000001));
  assert.ok(centers.every(v=>Math.abs(v[2]-180)<2));
  for(let i=1;i<centers.length;i++)assert.ok((centers[i][2]-centers[i-1][2])*(i%2?-1:1)>0);
  assert.deepEqual(frame(tracks),a,'同一帧重绘不会追加鞋印');
});

test('鞋印采样不受帧率影响，转向只沿已走地面留短迹，传送不横穿画面',()=>{
  const slow=createFlatTracks(),fast=createFlatTracks();
  walk(slow,sand,4);walk(fast,sand,92);
  const positions=t=>frame(t).filter(v=>v[0]==='at').map(v=>v.slice(1));
  const a=positions(slow),b=positions(fast);
  assert.equal(a.length,b.length);
  a.forEach((p,i)=>p.forEach((v,k)=>assert.ok(Math.abs(v-b[i][k])<1e-8)));
  slow.step(sand,{x:146,y:180},{x:146,y:200});
  assert.ok(positions(slow).slice(10).every(v=>Math.abs(v[0]-146)<2));
  slow.step(sand,{x:146,y:200},{x:430,y:110});
  assert.equal(positions(slow).length,14,'大幅位置跳变不留下连线');
  slow.step(sand,{x:40,y:110},{x:44,y:110});
  assert.equal(positions(slow).length,14,'不连续起点不补画跨区脚印');
});

test('轨迹数量、距离和时间都有界，重置或关闭特效后不复活旧脚印',()=>{
  const tracks=createFlatTracks();
  for(let x=10;x<430;x++)tracks.step(sand,{x,y:180},{x:x+1,y:180});
  assert.ok(frame(tracks).filter(v=>v[0]==='at').length<=20);
  assert.ok(frame(tracks).filter(v=>v[0]==='at').every(v=>v[1]>330));
  assert.deepEqual(frame(tracks,{time:9}),[]);
  tracks.reset();walk(tracks);
  assert.ok(frame(tracks).length);
  assert.deepEqual(frame(tracks,{effects:false,dir:'n',age:.3}),[]);
  walk(tracks);
  assert.deepEqual(frame(tracks),[],'特效关闭期间的移动不累积');
  walk(tracks);assert.ok(frame(tracks).length);
  tracks.reset();assert.deepEqual(frame(tracks),[]);
});

test('沙地与塔东侧的山路接收真实步迹，不把别处移动或旧场景轨迹画在当前场景',()=>{
  const tracks=createFlatTracks();
  for(const room of ['palace_gate','tower_outer_road','tower_southern_desert']){
    walk(tracks,room);assert.deepEqual(frame(tracks,{room,dir:'ne',age:.3}),[]);
  }
  for(const room of [sand,'tower_eastern_desert','tower_southwest_desert',hills,'ranch_foothills','north_of_tower','ne_of_tower','east_of_tower','highway_eastern_desert','highway_western_desert','junction_western_desert','crossroads_southern_desert','southern_foothills','southern_dirt_road']){
    tracks.reset();walk(tracks,room);assert.equal(frame(tracks,{room}).filter(v=>v[0]==='at').length,10);
  }
  assert.deepEqual(frame(tracks,{room:sand}),[]);
});

test('无路砂粒在脚下短时回落，两处山麓的陡坡有下滑碎石，不消耗随机数',()=>{
  const original=Math.random;Math.random=()=>{throw Error('不得消耗剧情随机数');};
  try{
    const tracks=createFlatTracks(),player={x:370,y:160};
    const sandFrame=frame(tracks,{player,dir:'n',age:.3});
    assert.ok(sandFrame.some(v=>v[0]==='fill'));
    assert.notDeepEqual(sandFrame,frame(tracks,{player,dir:'n',age:.65}));
    assert.ok(sandFrame.filter(v=>v[0]==='move').every(v=>Math.hypot(v[1]-370,v[2]-160)<9));
    for(const room of [hills,'ranch_foothills','southern_foothills'])for(const dir of ['ne','e','se']){
      const rocks=frame(tracks,{room,player,dir,age:.4});
      assert.ok(rocks.some(v=>v[1]==='#493f4b'));
      assert.notDeepEqual(rocks,frame(tracks,{room,player,dir,age:.8}));
      assert.deepEqual(frame(tracks,{room,player,dir,age:1.5}),[]);
    }
    assert.ok(!frame(tracks,{room:hills,player,dir:'n',age:.4}).some(v=>v[1]==='#493f4b'));
    for(const age of [-1,Infinity,NaN,2])assert.deepEqual(frame(tracks,{dir:'ne',age}),[]);
    assert.deepEqual(frame(tracks,{dir:'in',age:.4}),[]);
    walk(tracks);frame(tracks,{time:4});
    assert.deepEqual(frame(tracks,{time:1}),[],'倒拨绘制时钟不会显示来自未来的脚印');
  }finally{Math.random=original;}
});
