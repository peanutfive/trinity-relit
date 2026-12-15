import assert from 'node:assert/strict';
import test from 'node:test';
import {drawHallwayAir} from '../hallway-art.js';
import {pointInPolygon} from '../world.js';

function frame(room,t,effects){
  const calls=[];
  const c=new Proxy({},{
    get:(_,name)=>(...args)=>{
      calls.push([name,...args]);
      if(name==='createRadialGradient')return {addColorStop:(...values)=>calls.push(['stop',...values])};
    },
    set:(_,name,value)=>{if(typeof value==='string'||typeof value==='number')calls.push([name,value]);return true;},
  });
  drawHallwayAir(c,room,t,effects);
  return calls;
}

test('逆光落在北口木板上，浮尘只在下楼口前的走廊里',()=>{
  const f=frame('hallway',3,true);
  assert.ok(f.some(([cmd,x,y])=>cmd==='translate'&&x===224&&y===56));
  const particles=f.filter(([cmd,x])=>cmd==='fillRect'&&x>0);
  assert.equal(particles.length,7);
  assert.ok(particles.every(([,x,y])=>x>146&&x<185&&y>=134&&y<=168));
});

test('冰库东侧天光擦过石地，阶面和门口保留原画，湿墙反光局限于砂浆接缝',()=>{
  const f=frame('icehouse',4,true);
  const clip=f.slice(0,f.findIndex(([cmd])=>cmd==='clip')).filter(([cmd])=>cmd==='moveTo'||cmd==='lineTo').map(v=>v.slice(1));
  assert.ok(pointInPolygon(315,166,clip));
  assert.ok(!pointInPolygon(369,135,clip));
  assert.ok(!pointInPolygon(448,78,clip));
  const beads=f.filter(([cmd,x,y])=>cmd==='fillRect'&&x>0&&y<86);
  assert.equal(beads.length,6);
  assert.ok(beads.every(([,x,y,w,h])=>x>110&&x<320&&y>=58&&y<80&&w<=.8&&h<=1.6));
});

test('减弱动效时两处均保留静止画面，其他房间不绘制这些效果',()=>{
  for(const room of ['hallway','icehouse']){
    assert.deepEqual(frame(room,0,false),frame(room,8,false));
    assert.notDeepEqual(frame(room,0,true),frame(room,4,true));
    const f=frame(room,0,true);
    assert.equal(f.filter(v=>v[0]==='save').length,f.filter(v=>v[0]==='restore').length);
  }
  assert.deepEqual(frame('sw_yard',0,true),[]);
});
