import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {reflectedSun,solarPosition,untilDusk} from '../river-sun.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {getHotspots} from '../interaction-catalog.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {shoreContact} from '../wabe-reflection.js';

function session(){
  const lines=[];
  const engine=createPrologueSession({ui:{
    text:line=>lines.push(line),system:line=>lines.push(line),
    location(){},inventory(){},userInput(){},
  }});
  async function input(command){
    lines.length=0;
    await engine.processInput(command);
    return lines.join('\n');
  }
  return {engine,input};
}

test('未装指针也能在山顶分辨五个太阳方位；翻面和读档保持实际物位',async()=>{
  assert.equal(solarPosition({room:'summit'}),0);
  assert.equal(solarPosition({room:'summit',flipped:true}),4);
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  const s=engine.state;
  s.take('gnomon');
  await input('n');
  assert.equal(s.room,'summit');
  for(const flip of [false,true]){
    s.flipped=flip;
    for(const [from,to,index] of [[0,38,0],[39,64,1],[65,103,2],[104,129,3],[130,168,4]]){
      for(const tick of [from,to]){
        s.setCnt('vertex_shadow_tick',tick);
        const side=flip?4-index:index;
        const bearing=['东','东南','南','西南','西'][side];
        assert.equal(solarPosition(s),side);
        assert.equal(solarPosition(s.serialize()),side);
        assert.equal(reflectedSun(s),undefined);
        const {turns,score}=s;
        assert.ok((await input('观察太阳')).includes('悬在'+bearing+'边'));
        assert.equal(s.turns,turns+1);
        assert.equal(s.score,score);
        assert.ok(s.has('gnomon'));
      }
    }
  }
  const restored=session();
  await restored.engine.deserialize(structuredClone(engine.serialize()));
  assert.ok(restored.engine.state.has('gnomon'));
  assert.equal(solarPosition(restored.engine.state),solarPosition(s));
  await restored.input('s');
  assert.equal(restored.engine.state.room,'meadow');
  assert.equal(solarPosition(restored.engine.state),undefined);
});

test('山顶等候在双日交替时立即结束，重读进度后沿用同一个初见标记',async()=>{
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  await input('n');
  const s=engine.state;
  s.setCnt('vertex_shadow_tick',167);
  s.setFlag('vertex_lever_up');
  assert.equal(untilDusk(s),2);
  const turns=s.turns;
  const first=await input('wait');
  assert.equal(s.turns,turns+2);
  assert.ok(first.includes('又一轮太阳'));
  assert.ok(s.hasFlag('twin_suns_seen'));
  const {engine:next,input:read}=session();
  await next.deserialize(structuredClone(engine.serialize()));
  const replay=next.state;
  replay.setCnt('vertex_shadow_tick',168);
  const repeated=await read('examine sun');
  assert.match(repeated,/西边的天空[\s\S]*镜像正在东方/);
  assert.doesNotMatch(repeated,/又一轮太阳/);
  assert.equal(replay.turns,turns+3);
  replay.clearFlag('vertex_lever_up');
  replay.setCnt('vertex_shadow_tick',168);
  assert.equal(untilDusk(replay),Infinity);
  assert.doesNotMatch(await read('wait'),/地平线/);
  assert.equal(replay.turns,turns+7);
  assert.equal(replay.cnt('vertex_shadow_tick'),168);
});

test('观察山顶复用当前房描且不改位置，镜面热点在第一及备用动作上同时反转朝向',async()=>{
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  await input('n');
  const s=engine.state;
  s.clearFlag('vertex_lever_up');
  const start=s.turns,description=await input('look');
  for(const command of ['examine hill','x summit','观察山顶'])assert.equal(await input(command),description);
  assert.equal(s.room,'summit');
  assert.equal(s.turns,start+4);
  const spot={x:40,y:100,faceAt:[24,50],focusPoint:[32,44],alternate:{x:50,y:120,faceAt:[37,66]}};
  const mirrored=shoreContact(spot);
  assert.deepEqual(mirrored.faceAt,[456,50]);
  assert.deepEqual(mirrored.focusPoint,[448,44]);
  assert.deepEqual(mirrored.alternate.faceAt,[443,66]);
  assert.deepEqual(shoreContact(mirrored),spot);
});

test('未配指针的新旅程可等到影子，北追被山壁挡住，最后才恢复远影',async()=>{
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  const s=engine.state;
  await input('n');
  const {turns,score}=s;
  assert.match(await input('examine tip'),/看不到影尖/);
  assert.match(await input('follow shadow'),/没法跟上/);
  assert.equal(s.turns,turns);
  assert.match(await input('look east'),/三角形/);
  assert.match(await input('look north'),/树林/);
  assert.match(await input('examine mushroom'),/往西/);
  assert.match(await input('examine triangle'),/剃刀/);
  assert.match(await input('wait'),/影子的边缘/);
  assert.equal(s.cnt('vertex_shadow_tick'),13);
  assert.match(await input('examine tip'),/向北/);
  assert.match(await input('follow shadow'),/向北走去[\s\S]*滚下去/);
  assert.equal(s.room,'summit');
  assert.equal(s.cnt('vertex_shadow_tick'),15);
  await input('wait');
  assert.match(await input('wait'),/向北移去/);
  assert.equal(s.cnt('vertex_shadow_tick'),20);
  assert.match(await input('wait'),/快看不见/);
  assert.equal(s.cnt('vertex_shadow_tick'),24);
  assert.match(await input('wait'),/消失在北方/);
  assert.equal(s.cnt('vertex_shadow_tick'),26);
  assert.match(await input('examine shadow'),/向西延伸/);
  assert.equal(s.score,score);
});

test('翻面时远影、菌群与地标换边，定住影尖后等候不漂移',async()=>{
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  for(const c of ['n','e','e','se','w','n','u','s','d','e','nw','n','se','e'])await input(c);
  const s=engine.state;
  assert.ok(s.flipped);
  assert.equal(s.room,'summit');
  s.clearFlag('vertex_lever_up');
  assert.match(await input('look west'),/三角形/);
  assert.match(await input('examine mushroom'),/往东/);
  assert.match(await input('examine shadow'),/静静/);
  assert.match(await input('follow shadow'),/一动也不动/);
  const then=s.cnt('vertex_shadow_tick'),turns=s.turns;
  await input('wait');
  assert.equal(s.turns,turns+4);
  assert.equal(s.cnt('vertex_shadow_tick'),then);
});

test('一昼夜中每个观察点都能落脚，原向与翻面点画和面向操作选中同一物件',async()=>{
  const {engine,input}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
  await input('n');
  const s=engine.state;
  for(const flipped of [false,true]){
    s.flipped=flipped;
    const scene=activeSceneLayout(s.room,s);
    for(let tick=0;tick<169;tick++){
      s.setCnt('vertex_shadow_tick',tick);
      const spots=getHotspots(s);
      assert.equal(spots.length,4);
      for(const spot of spots){
        const {x,y,focusPoint:[u,v]}=spot;
        assert.equal(isBlocked(scene,x,y),false,spot.id+' '+tick);
        assert.equal(nearbyTarget(spots,{x,y,face:'up'})?.id,spot.id);
        assert.equal(pointerTarget(spots,{x:u,y:v},{padding:10})?.id,spot.id);
      }
    }
  }
});

test('翻面前后从梯脚看山、看树篱和水流，地标方向与原路吻合',async()=>{
  for(const turned of [false,true]){
    const {engine,input}=session();
    await engine.transitionChapter({to:'wabe',roomCandidates:['meadow']});
    await input('n');await input('e');
    if(turned){
      for(const c of ['e','se','w','n','u','s','d','e','nw','n','se'])await input(c);
    }
    const s=engine.state;
    const forest=await input('look');
    assert.match(forest,turned?/westward[\s\S]*visible to the east/:/eastward[\s\S]*visible to the west/);
    assert.equal(engine.rooms[s.room].exits(s)[turned?'e':'w'],'summit');
    await input('n');
    assert.match(await input('look'),turned?/east and southwest/:/west and southeast/);
    await input(turned?'w':'e');
    assert.match(await input('look'),/hypotenuse/);
    await input(turned?'w':'e');
    assert.match(await input('look'),turned?/south and west/:/south and east/);
  }
});
