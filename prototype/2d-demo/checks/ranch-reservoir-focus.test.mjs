import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.Image=class{complete=true;naturalWidth=1619;naturalHeight=971;set src(url){this.url=url;this.onload?.();}};
const {ranchMotion,drawRanchMotion}=await import('../ranch-art.js');
function state(effects=true,location='inventory',flags=['binoculars_broken']){
  return {room:'south_reservoir',chapter:'ranch',turns:21,counters:{},flags,
    itemLoc:{binoculars:location},visual:{effects,player:{x:235,y:133}}};
}
function observed(before,noun){
  return {...before,turns:before.turns+1,counters:{binoculars_shore_target:noun==='reservoir'?1:2}};
}
function shot(command,t,before=state()){
  const m=ranchMotion(before,observed(before,command.split(' ')[2]),command);
  assert.ok(m);
  const log=[];
  const ctx=new Proxy({},{get:(_,key)=>(...args)=>log.push([key,...args])});
  drawRanchMotion(ctx,m,t);
  return log;
}
test('南岸真实水面与风车有独立画心，并沿用同一双圆镜框',()=>{
  const water=shot('look at reservoir through binoculars',.7),mill=shot('look at windmill through binoculars',.7);
  const waterImage=water.find(c=>c[0]==='drawImage'),millImage=mill.find(c=>c[0]==='drawImage');
  assert.ok(waterImage[1].url.endsWith('/ranch-reservoir-south_reservoir-v1.png'));
  assert.ok(millImage[1].url.endsWith('/ranch-reservoir-under_windmill-damaged-v1.png'));
  const intact=shot('look at windmill through binoculars',.7,state(true,'inventory',[]));
  assert.ok(intact.find(c=>c[0]==='drawImage')[1].url.endsWith('/ranch-reservoir-under_windmill-v1.png'));
  assert.deepEqual(waterImage.slice(2),[-153,-53,480,288]);
  assert.deepEqual(millImage.slice(2),[-279,-89,480,288]);
  const lenses=water.filter(c=>c[0]==='arc');
  assert.equal(lenses.length,2);assert.deepEqual(lenses,mill.filter(c=>c[0]==='arc'));
});
test('持有并明确对准目标才举镜；关闭动效时从第一帧就是最终光学取景',()=>{
  for(const noun of ['reservoir','windmill']){
    const cmd='look at '+noun+' through binoculars';
    for(const location of ['south_reservoir','pocket']){
      const inaccessible=state(true,location);
      assert.equal(ranchMotion(inaccessible,observed(inaccessible,noun),cmd),null);
    }
    const still=state(false,'worn');
    assert.deepEqual(shot(cmd,0,still),shot(cmd,.95,still));
    assert.deepEqual(shot(cmd,0,still),shot(cmd,.95));
    assert.notDeepEqual(shot(cmd,0),shot(cmd,.95));
  }
  assert.equal(ranchMotion(state(),observed(state(),'reservoir'),'examine reservoir'),null);
});

function jumpStates(floor=false){
  const player={x:273,y:117,face:'left'};
  const hotspots=floor?[{id:'cottage:cage',x:201,y:142},{id:'cottage:cage-door',pointerShape:{x:208,y:134}}]:[];
  const before={room:'windmill',chapter:'ranch',turns:31,itemLoc:{cage:floor?'windmill':'inventory',lemming:'cage'},
    visual:{effects:true,player,hotspots}};
  const after={...before,turns:32,itemLoc:{...before.itemLoc,lemming:'destroyed',dead_lemming:'underwater'}};
  return {before,after};
}
function jumpFrame(m,seconds){
  const log=[],ctx=new Proxy({},{get:(_,k)=>(...args)=>log.push([k,...args])});
  drawRanchMotion(ctx,m,seconds/m.duration);return log;
}
test('从正常梯顶的手持鸟笼或地面独立笼门跑出，越过木台侧边，在左侧池水留下小水圈',()=>{
  for(const floor of [false,true]){
    const {before,after}=jumpStates(floor);
    const m=ranchMotion(before,after,'open cage');
    assert.equal(m.kind,'lemming_jump');
    assert.deepEqual(m.source,floor?{x:208,y:134}:{x:266,y:103});
    assert.deepEqual(m.path.at(-1),[165,92]);
    assert.ok(jumpFrame(m,.1).some(call=>call[0]==='drawImage'&&call[1].url.endsWith('/tundra-props-v1.png')));
    const air=jumpFrame(m,m.launch+.24),point=air.find(call=>call[0]==='translate');
    assert.ok(point[1]<165 && point[1]>66 && point[2]<92);
    assert.ok(!air.some(call=>call[0]==='ellipse'));
    const wet=jumpFrame(m,m.launch+.72);
    assert.ok(!wet.some(call=>call[0]==='drawImage'));
    assert.ok(wet.some(call=>call[0]==='ellipse'&&call[1]===66&&call[2]===135));
  }
});
test('落水但动物仍在鸟笼内、重复行动、读档和关闭动效都不触发风车台上的独立跃水',()=>{
  const {before,after}=jumpStates();
  for(const [a,b] of [[after,{...after,turns:33}],[before,before],
    [before,{...after,itemLoc:{...after.itemLoc,dead_lemming:'cage'}}],
    [before,{...after,visual:{...after.visual,effects:false}}]])
    assert.equal(ranchMotion(a,b,'open cage'),null);
  assert.equal(ranchMotion(before,{...after,room:'reservoir'},'take binoculars').kind,'fall');
});
