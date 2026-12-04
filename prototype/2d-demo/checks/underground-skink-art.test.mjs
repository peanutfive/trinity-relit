import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skinkMotion,skinkPose,flightPage,drawSkinkDetail,skinkArt} from '../underground-skink-art.js';
globalThis.Image=class{complete=true;naturalWidth=480;naturalHeight=160;};
const {undergroundLighting,tunnelEmitters}=await import('../underground-art.js');

const mid='underground_2',west='underground_1';
const seen='underground_skink_seen',hidden='underground_skink_in_crevice';
const state=(room,flags=[],itemLoc={splinter:'inventory'})=>({chapter:'underground',room,flags,itemLoc});
test('只有中室与西室的首次已见状态变化才能重演画面，照明和读档分别处理',()=>{
  const first=state(mid,[seen]),last=state(west,[seen,hidden]);
  assert.equal(skinkMotion(state('underground_3'),first),'west');
  assert.equal(skinkMotion(first,last),'crevice');
  assert.equal(skinkMotion(state(west,[seen],{}),last),'crevice');
  assert.equal(skinkMotion(state(mid),state(mid,[seen],{})),null);
  assert.equal(skinkMotion(first,first),null);
  assert.equal(skinkMotion(last,last),null);
});
test('小石龙子沿实际西向通道跑，西室跃进前壁裂隙；低动态定格且播完消失',()=>{
  const start=skinkPose('west',.01),corner=skinkPose('west',2.2);
  assert.ok(start.x>120 && start.width<=5.2);
  assert.ok(corner.x<40 && corner.y<125);
  const leap=skinkPose('crevice',1.37),hide=skinkPose('crevice',1.79);
  assert.ok(leap.x>232 && leap.x<243 && leap.y<181);
  assert.ok(hide.x>=232 && hide.x<236 && hide.y>185 && hide.visible<.24);
  for(const [kind,duration] of [['west',2.6],['crevice',1.9]]){
    assert.deepEqual(skinkPose(kind,.02,true),skinkPose(kind,1.6,true));
    assert.equal(skinkPose(kind,duration),null);
  }
});
test('近景取自当时房间和实际动物素材；不会在读档或动作结束后显示',()=>{
  assert.equal(readFileSync(new URL('../'+skinkArt,import.meta.url)).toString('ascii',8,12),'WEBP');
  for(const [kind,age,plate] of [['west',.25,'ug-middle-v1.png'],['crevice',1.34,'ug-entry-v2.webp']]){
    const images=[],bg={naturalWidth:1600,naturalHeight:960},sprite={naturalWidth:480,naturalHeight:160};
    const c=new Proxy({globalAlpha:1,drawImage(img){images.push(img);}},{get:(o,k)=>k in o?o[k]:()=>{}});
    const art=id=>id===skinkArt?sprite:id.endsWith(plate)?bg:null;
    drawSkinkDetail(c,kind,age,art,'splinter');
    assert.equal(images[0],bg);assert.ok(images.includes(sprite));
    const count=images.length;drawSkinkDetail(c,kind,5,art,'lantern');assert.equal(images.length,count);
  }
});
test('木片和灯落在何处就从何处发光，带走、熄灭后清除对应光源',()=>{
  const player={x:325,y:166},objects=[{itemId:'splinter',x:235,y:189},{itemId:'lantern',x:180,y:189}];
  const s=state(mid,['lantern_on'],{splinter:mid,lantern:mid});
  assert.deepEqual(tunnelEmitters(s,player,objects),[{id:'lantern',x:180,y:180},{id:'splinter',x:235,y:186}]);
  s.itemLoc.lantern='inventory';s.itemLoc.splinter=west;
  assert.deepEqual(tunnelEmitters(s,player,objects),[{id:'lantern',x:329,y:155}]);
  s.flags=[];assert.deepEqual(undergroundLighting(s),{lantern:false,splinter:false});
});
test('慢读环境说明时停在初见姿势，翻到西逃或跃入裂缝的页才起跑',()=>{
  assert.equal(flightPage('west','在木片闪烁的微光下',false),false);
  assert.equal(flightPage('west','慌忙向西侧隧道逃去。',false),true);
  assert.equal(flightPage('crevice','With a nimble leap',false),true);
  assert.equal(flightPage('west','',true),true);
  assert.deepEqual(skinkPose('crevice',0,true),skinkPose('crevice',0));
});
