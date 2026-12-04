import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cottageWallMap,drawCottageWallMap,drawCottageMapDetail} from '../cottage-wall-map-art.js';

const asset={naturalWidth:576,naturalHeight:488};
function record(){
  const calls=[];
  const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...args)=>{calls.push([k,...args]);}});
  return {ctx,calls};
}
test('墙上替换图完整覆盖旧盘的墨线，外缘渐隐；钉纸与锅沿、鸟笼互不占位',()=>{
  const bytes=readFileSync(new URL('../'+cottageWallMap,import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.toString('ascii',12,16),'VP8X');
  assert.ok(bytes[20]&16,'透明边缘');
  assert.equal(bytes.readUIntLE(24,3)+1,asset.naturalWidth);
  assert.equal(bytes.readUIntLE(27,3)+1,asset.naturalHeight);
  const {ctx,calls}=record();assert.ok(drawCottageWallMap(ctx,src=>src===cottageWallMap?asset:null));
  assert.deepEqual(calls,[['drawImage',asset,206,16,72,61]]);
  const [, ,x,y,w,h]=calls[0];
  assert.ok(x<217 && x+w>267 && y<27 && y+h>68);
  assert.ok(y+h<83 && x+w<302,'锅和右侧栅笼仍绘自己的素材');
});
test('近看从同一张旧纸取样，四颗钉均在取景内，详情留在对白上方',()=>{
  const {ctx,calls}=record();
  assert.ok(drawCottageMapDetail(ctx,src=>src===cottageWallMap?asset:null));
  assert.deepEqual(calls.filter(c=>c[0]==='drawImage'),[['drawImage',asset,0,0]]);
  assert.ok(calls.some(c=>c[0]==='translate'&&c[1]===166&&c[2]===6));
  assert.ok(calls.some(c=>c[0]==='rect'&&c[3]===148&&c[4]===126));
  const window={left:44,top:37,right:532,bottom:454};
  for(const [x,y] of [[81,71],[500,71],[81,424],[501,424]])
    assert.ok(x>=window.left&&x<window.right&&y>=window.top&&y<window.bottom);
  assert.equal(drawCottageMapDetail(ctx,()=>null),false);
});
test('只有读到新添笔迹分支才显示铅笔线，远景与近看使用同一组墨点',()=>{
  const points=calls=>calls.filter(c=>['moveTo','lineTo','bezierCurveTo'].includes(c[0]));
  const close=record(),wall=record(),first=record(),get=()=>asset;
  drawCottageMapDetail(close.ctx,get,true);drawCottageWallMap(wall.ctx,get,true);drawCottageMapDetail(first.ctx,get);
  assert.ok(points(close.calls).length>=8);assert.deepEqual(points(close.calls),points(wall.calls));
  assert.equal(points(first.calls).length,0);
});
test('竖屏把图纸放大到 220×188，左上角房名和顶部保留净空',()=>{
  const {ctx,calls}=record();
  assert.ok(drawCottageMapDetail(ctx,()=>asset,false,true));
  assert.ok(calls.some(c=>c[0]==='translate'&&c[1]===130&&c[2]===11));
  assert.ok(calls.some(c=>c[0]==='rect'&&c[3]===220&&c[4]===188));
  assert.deepEqual(calls.filter(c=>c[0]==='drawImage'),[['drawImage',asset,0,0]]);
});
