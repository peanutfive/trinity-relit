import assert from 'node:assert/strict';
import test from 'node:test';
import {drawCraterDawn,drawDesertFlare,desertSkyPlate,skyFrame} from '../desert-flare-art.js';

test('赶路时天空特写避开公路北口和对侧的旅客，南口仍居中',()=>{
  for(const portrait of [false,true]){
    for(const x of [154,240,326]){
      const frame=skyFrame(portrait,{x,y:116});
      assert.ok(frame.x>=x+17 || frame.x+frame.w<=x-17);
    }
    for(const x of [187,240,293]){
      const frame=skyFrame(portrait,{x,y:145},0,1.78);
      assert.ok(frame.x>=x+22||frame.x+frame.w<=x-22);
    }
    const south=skyFrame(portrait,{x:240,y:238});
    assert.equal(south.x+south.w/2,240);
    for(const top of [62,95,126]){
      const below=skyFrame(portrait,{x:236,y:236},top);
      assert.ok(below.y>=top&&below.y+below.h<288);
      assert.ok(below.y+below.h<=191||below.x>=253);
    }
  }
});

test('浅坑晨光随当地时钟变化，停留在同一回合不变，未记录当地时间的旧档保留原貌',()=>{
  const colors=[];
  const ctx={save(){},restore(){},createLinearGradient(){return {addColorStop(){}};},
    fillRect(){if(typeof this.fillStyle==='string')colors.push(this.fillStyle);}};
  drawCraterDawn(ctx,{turns:999,counters:{}});
  assert.equal(colors.length,0);
  for(const turns of [224,322,322])drawCraterDawn(ctx,{turns,counters:{desert_clock_arrival_turn:201}});
  assert.notEqual(colors[0],colors[1]);assert.equal(colors[1],colors[2]);
});

function frame(stage,age,effects,portrait=false,loaded=true) {
  const calls=[], image={naturalWidth:1440,naturalHeight:864};
  const ctx={
    save(){},restore(){},beginPath(){},lineTo(){},moveTo(){},stroke(){},strokeRect(){},fillRect(){},fill(){},
    scale(){},translate(){},drawImage(...args){calls.push(['plate',...args.slice(1)]);},
    createRadialGradient(){return {addColorStop(){}};},
    arc(x,y){calls.push(['light',x,y]);},
  };
  const shown=drawDesertFlare(ctx,url=>{
    assert.equal(url,desertSkyPlate);
    return loaded?image:null;
  },stage,age,effects,skyFrame(portrait));
  return {shown,calls};
}

test('只在三条已见警光的叙述页取章内真实地平线；原画未就绪不会报告已绘出',()=>{
  assert.deepEqual(frame(0,.7,true),{shown:false,calls:[]});
  assert.deepEqual(frame(1,0,true,false,false),{shown:false,calls:[]});
  for(const portrait of [false,true]){
    assert.deepEqual(frame(1,.7,true,portrait).calls[0],['plate',6,9,624,258,0,0,208,86]);
  }
});
test('每道远光有不同的轨迹，第二道先熄灭，低动态阅读可一直看见静帧',()=>{
  const lights=[1,2,3].map(stage=>frame(stage,.72,true).calls[1]);
  assert.equal(new Set(lights.map(v=>v.slice(1).join(','))).size,3);
  assert.notDeepEqual(frame(1,.4,true),frame(1,1,true));
  assert.equal(frame(1,1.55,true).calls.length,2);
  assert.equal(frame(2,1.55,true).calls.length,1);
  assert.equal(frame(3,2.5,true).calls.length,1);
  for(const stage of [1,2,3]){
    assert.deepEqual(frame(stage,0,false),frame(stage,10,false));
    assert.equal(frame(stage,10,false).calls[1][0],'light');
  }
});
