import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {buildChapterMap} from '../chapter-map.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {resolveInteraction} from '../interaction-intent.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {positionWaterTarget} from '../ranch-actions.js';
import {isRanchTrail,ranchClue,sandApproach,sandForecast,exposedRoad,needsSprint,trailTime} from '../ranch-exploration.js';
import {JEEP_CABIN,jeepStep,jeepClue,driverSideContains,walletChoices,walletPart} from '../jeep-interior-view.js';
import {roadrunnerView} from '../roadrunner-story.js';

const base='base_of_tower',junction='nw_of_tower',inner='tower_nw_road',outer='tower_outer_road';
const stops=[base,junction,inner,outer],route=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);
async function atLights(){
  const g=await atTower();
  for(const room of stops.slice(1))await go(g,'run nw',room,10);
  return g;
}

test('西北三段公路往返都能预看，按表计时，临近灯下的警告不当作第四段',async()=>{
  const g=await atTower();
  for(const [dir,path] of [['nw',stops.slice(1)],['se',stops.slice(0,-1).reverse()]]){
    for(const room of path){
      const s=g.state,e=route(s,dir),before=s.serialize();
      const p=sandApproach(s.room,e,{x:231,y:167});
      assert.ok(p);
      assert.equal(sandApproach(s.room,e,p),null);
      assert.equal(sandForecast(s,e,false,false),'步行 5分');
      assert.equal(sandForecast(s,e,false,true),'长按跑 2分30秒');
      assert.equal(e.target,room);
      assert.deepEqual(s.serialize(),before);
      await go(g,'run '+dir,room,10);
      if(room===outer)assert.equal(isRanchTrail(outer,route(g.state,'nw')),false);
    }
  }
});

test('灯下先警告不扣表，观察后标志跨存读，退回路肩再来仍需避光',async()=>{
  const g=await atLights(),start=g.serialize();
  for(const command of ['nw','examine shelters']){
    await g.deserialize(start);
    const e=route(g.state,'nw');
    assert.equal(exposedRoad(g.state,e),false);
    await g.processInput(command);
    assert.equal(g.state.turns,start.state.turns+(command==='nw'?0:1));
    await g.deserialize(g.serialize());
    assert.ok(exposedRoad(g.state,e));
    assert.match(ranchClue(g.state),/暴露/);
    await go(g,'examine shelters',outer,1);
    await go(g,'run se',inner,10);
    await go(g,'run nw',outer,10);
    assert.ok(exposedRoad(g.state,e));
    const last=g.state.turns;
    await g.processInput('nw');
    assert.equal(g.state.turns,last);assert.ok(g.state.dead);
  }
});

test('西北公路实景已合并的同一条路肩，章节地图只显示画中能走的方位',()=>{
  const sand='tower_southwest_desert',north='tower_northern_desert';
  const state={chapter:'desert',room:outer,visited:[junction,inner,outer,sand,north]};
  const map=buildChapterMap({state,scenes:SCENES});
  for(const [from,to,dir] of [[junction,sand,'sw'],[inner,sand,'s'],[outer,sand,'sw'],[outer,north,'n']]){
    const node=map.nodes.find(n=>n.id===from);
    assert.deepEqual(node.exits.filter(e=>e.to===to).map(e=>e.direction),[dir]);
  }
});

test('西北沿线弯道和两段公路，脚下按键和直接点路面观察相同，右侧车门可独立触摸',()=>{
  const s=new GameState();s.chapter='desert';
  for(const [room,x,y] of [[junction,140,146],[inner,174,167],[outer,187,153]]){
    s.room=room;
    const objects=getHotspots(s).map(o=>positionWaterTarget(o,{x,y}));
    assert.equal(pointerTarget(objects,{x,y})?.id,room+':road');
    for(const face of ['up','down','left','right'])
      assert.equal(nearbyTarget(objects,{x,y,face})?.id,room+':road');
  }
  for(const portrait of [false,true]){
    assert.equal(driverSideContains({x:portrait?302:282,y:portrait?112:62},portrait),true);
    assert.equal(driverSideContains({x:160,y:94},portrait),false);
  }
});

test('车门近看接上车，门槛闭锁时保留原时钟，走鹃留在车外',async()=>{
  const g=await atLights();
  assert.equal(jeepStep(g.state,'examine jeep').command,'open door');
  await go(g,'open door',outer,1);
  const next=jeepStep(g.state,'open door');
  assert.equal(next.command,'enter jeep');
  await g.processInput(next.command);
  assert.equal(g.state.room,JEEP_CABIN);
  assert.equal(roadrunnerView(g.state).birdRoom,outer);
  assert.equal(jeepStep(g.state,'open door'),null);
  assert.match(jeepClue(g.state,false),/左右.*门槛/);
  await g.processInput('close door');
  assert.match(jeepClue(g.state,true),/轻触.*关着/);
  const turns=g.state.turns;
  await g.processInput('out');
  assert.equal(g.state.turns,turns);
  assert.equal(g.state.room,JEEP_CABIN);
  await g.processInput('open door');
  await go(g,'out',outer,1);
});

test('钱包收起、超重拒绝和重读都保留就地翻开，抽走照片后不再显示夹内照片',async()=>{
  const g=await atLights();
  await g.processInput('enter jeep');
  const s=g.state;
  for(const id of ['cage','bandage','paper_bird','ruby'])s.take(id);
  s.placeItem('lemming','cage');s.wear('shroud');
  const id=JEEP_CABIN+':wallet',observed=new Set([id]);
  const walletCommand=()=>resolveInteraction(g.state,getHotspots(g.state).find(o=>o.id===id),{observed});
  assert.equal(walletCommand(),'examine wallet');
  const choices=cmd=>walletChoices(g.state,cmd).map(a=>a.command);
  assert.deepEqual(choices('examine wallet'),['open wallet','take wallet']);
  await g.processInput('take wallet');
  assert.equal(s.itemAt('wallet'),JEEP_CABIN);
  await g.deserialize(g.serialize());
  assert.equal(walletCommand(),'examine wallet');
  assert.deepEqual(choices('take wallet'),['open wallet']);
  await g.processInput('open wallet');
  assert.deepEqual(choices('open wallet'),['examine snapshot','close wallet']);
  const start=g.state.turns,score=g.state.score;
  for(const cmd of ['examine snapshot','examine boy in snapshot','take snapshot'])await g.processInput(cmd);
  assert.equal(g.state.turns,start+3);
  assert.equal(g.state.score,score);
  assert.equal(g.state.itemAt('snapshot'),'inventory');
  assert.equal(keyboardInteraction(g.state,null,{heldItem:'snapshot'})?.command,'examine snapshot');
  assert.match(jeepClue(g.state,false),/空了/);
  assert.deepEqual(choices('examine wallet'),['close wallet','take wallet']);
  await g.processInput('close wallet');
  assert.ok(!getHotspots(g.state).some(o=>o.id===JEEP_CABIN+':snapshot'));
});

test('手指和鼠标按放大后的夹层位置取景，合着或空着时不能细看',()=>{
  const wallet=SCENES[JEEP_CABIN].cabin.wallet;
  for(const [portrait,x,y] of [[true,322,140],[false,303,81]]){
    assert.equal(walletPart({x,y},portrait,wallet,true,true),'wallet-see-photo');
    assert.equal(walletPart({x,y},portrait,wallet,true,false),'wallet-fold');
    assert.equal(walletPart({x,y},portrait,wallet,false,true),'wallet-fold');
    assert.equal(walletPart({x:450,y:35},portrait,wallet,true,true),undefined);
  }
});

test('西南荒漠进沙和回程不同价，余量以可继续操作的最后一拍为界',()=>{
  const s=new GameState();
  s.chapter='desert';s.wear('watch');s.setCnt('desert_clock_arrival_turn',200);
  for(const [room,dir] of [[inner,'s'],[outer,'sw']]){
    s.room=room;
    const e=route(s,dir);
    for(const [left,expected,sprint] of [[9,/赶路也来不及/,false],[10,/只够跑去.*来不及折返/,true],
      [19,/只够跑去/,true],[20,/^来不及折返$/,false],[29,/来不及折返/,false],
      [30,/来回都得赶路/,true],[39,/来回都得赶路/,true],[40,/至少跑一程/,false],
      [49,/至少跑一程/,false],[50,/步行 5分/,false]]){
      s.turns=324-left;
      const before=s.serialize();
      assert.match(sandForecast(s,e,false,false),expected);
      assert.equal(needsSprint(s,e),sprint);
      assert.deepEqual(s.serialize(),before);
    }
    s.turns=308;
    assert.match(sandForecast(s,e,false,true),/长按跑去.*来不及折返/);
    s.take('watch');
    assert.equal(sandForecast(s,e,false,true),'');
    assert.equal(needsSprint(s,e),false);
    s.wear('watch');
  }
  s.setCnt('desert_clock_arrival_turn',-1);
  assert.equal(sandForecast(s,route(s,'sw'),false,true),'');
  s.room=inner;
  const exit=route(s,'s');
  for(const x of [148,217]){
    const finger={x,y:274};
    const stop=sandApproach(inner,exit,{x:397,y:222},finger);
    assert.deepEqual(stop,{x,y:248});
    assert.equal(sandApproach(inner,exit,stop,finger),null);
  }
});

test('荒漠从两段公路进入后北、东北回原路，正东是否确定取决于来向',async()=>{
  for(const road of [inner,outer]){
    const g=await atLights();
    if(road===inner)await go(g,'run se',inner,10);
    await go(g,road===inner?'run s':'run sw','tower_southwest_desert',10);
    const save=g.serialize();
    for(const dir of ['n','ne']){
      await g.deserialize(save);
      const s=g.state,back=route(s,dir);
      assert.match(ranchClue(s),road===outer?/东北.*正北.*灯光公路/:/北边.*塔西北公路/);
      assert.equal(back.target,road);
      assert.equal(trailTime(s,back,false),'步行 7分30秒');
      assert.equal(trailTime(s,back,true),'跑 5分');
      const east=sandForecast(s,route(s,'e'),false,false);
      assert.equal(east.includes('去向不定'),road===outer);
      assert.equal(sandForecast(s,route(s,'w'),false,false),'');
      await go(g,'run '+dir,road,20);
    }
  }
});
