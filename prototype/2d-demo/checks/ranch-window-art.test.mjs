import test from 'node:test';
import assert from 'node:assert/strict';
import {drawRanchWindow} from '../ranch-window-art.js';

function recorder(canvas){
  const calls=[];
  const ctx=new Proxy({canvas},{
    get(target,key){
      if(key==='canvas')return target.canvas;
      return (...args)=>{
        calls.push([key,...args]);
        if(key==='createLinearGradient'||key==='createRadialGradient')
          return {addColorStop:(...stop)=>calls.push(['stop',...stop])};
      };
    },
  });
  return {ctx,calls};
}

test('其他房间不画窗。东南房与卧室相同的窗画保持图上比例、落在门框与地板以外',()=>{
  const {ctx,calls}=recorder();
  for(const room of ['hallway','front_deck','spare_room'])assert.equal(drawRanchWindow(ctx,room),false);
  assert.deepEqual(calls,[]);
  assert.equal(drawRanchWindow(ctx,'se_room'),true);
  assert.deepEqual(calls.slice(0,2),[['save'],['translate',318,13]]);
  assert.deepEqual(calls.at(-1),['restore']);
  const sePainting=calls.slice(2);
  calls.length=0;
  drawRanchWindow(ctx,'bedroom');
  assert.deepEqual(calls.slice(0,3),[['save'],['translate',104-26*.68,30-27*.68],['scale',.68,.68]]);
  assert.deepEqual(calls.slice(3),sePainting);
  assert.ok(30-27*.68+55*.68<50);
});

test('场景与放大镜共用同一张静态高分辨率窗画；缩放镜头时不会重新生成玻璃灰尘',()=>{
  let allocations=0;
  const brush=recorder(),surface={getContext:()=>brush.ctx};
  const {ctx,calls}=recorder({ownerDocument:{createElement:()=>{allocations++;return surface;}}});
  drawRanchWindow(ctx,'se_room');
  const count=brush.calls.length;
  assert.ok(count>300);assert.deepEqual([surface.width,surface.height],[260,275]);
  ctx.scale(4,4);ctx.translate(-344,-40);drawRanchWindow(ctx,'se_room');
  drawRanchWindow(ctx,'bedroom');
  assert.equal(allocations,1);assert.equal(brush.calls.length,count);
  const stamps=calls.filter(([name])=>name==='drawImage');
  assert.equal(stamps.length,3);assert.ok(stamps.every(([,image])=>image===surface));
  assert.deepEqual(stamps[0].slice(2),[0,0,52,55]);
});
