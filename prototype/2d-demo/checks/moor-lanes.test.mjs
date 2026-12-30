import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {buildChapterMap} from '../chapter-map.js';
import {roomArrival} from '../arrivals.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {SCENES,activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {makeVisualSave,restoreVisualSave} from '../save.js';
import {paintedFeet} from '../wabe-reflection.js';
import {exitDistance,findPath,isBlocked} from '../world.js';

async function moor(flip){
  const game=createPrologueSession();
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(flip)for(const cmd of 's se w n u s d e nw n'.split(' '))await game.processInput(cmd);
  await game.processInput(flip?'nw':'ne');
  assert.equal(game.state.room,'under_cliff');
  await game.processInput(flip?'sw':'se');
  assert.equal(game.state.room,'moor');
  assert.equal(game.state.flipped,flip);
  return game;
}

const moorPaths=[
  ['nw','ne','under_cliff','se','sw'],
  ['w','e','the_bend','e','w'],
  ['n','n','craters_edge','s','s'],
];
const rimPaths=[
  ['nw','ne','bluff','se','sw'],
  ['sw','se','the_bend','ne','nw'],
  ['w','e','under_cliff','e','w'],
  ['s','s','moor','n','n'],
  ['d','d','crater','u','u'],
];

test('两面的荒野与坑沿各路均可往返，地图只在真正的坡道上标一次上下坑',async()=>{
  for(const flip of [false,true]){
    const game=await moor(flip);
    for(const [room,paths] of [['moor',moorPaths],['craters_edge',rimPaths]]){
      if(room==='craters_edge')await game.processInput('n');
      const origin=game.serialize();
      for(const [normal,mirror,target,back,mirrorBack] of paths){
        await game.deserialize(structuredClone(origin));
        const s=game.state,dir=flip?mirror:normal,returnDir=flip?mirrorBack:back;
        const exits=sceneExits(room,s,game.rooms).filter(o=>o.target===target);
        assert.equal(exits.length,1,room+' → '+target);
        assert.equal(exits[0].dir,dir);
        const turn=s.turns,score=s.score;
        await game.processInput(dir);
        assert.equal(s.room,target,room+' '+dir);
        const routes=sceneExits(target,s,game.rooms),scene=activeSceneLayout(target,s);
        const point=roomArrival(scene,{fromRoom:room,direction:dir,exits:routes});
        assert.equal(point?.matched,true,target+' ← '+room);
        assert.equal(point.entrance,returnDir);
        assert.equal(isBlocked(scene,point.x,point.y),false);
        assert.ok(routes.every(e=>exitDistance(e,point)>e.radius));
        await game.processInput(returnDir);
        assert.equal(s.room,room);
        const {edges}=buildChapterMap({state:s,rooms:game.rooms,scenes:SCENES});
        const mapped=(from,to)=>edges.filter(e=>e.from===from&&e.to===to).map(e=>e.direction);
        assert.deepEqual(mapped(room,target),[dir]);
        assert.deepEqual(mapped(target,room),[returnDir]);
        assert.equal(s.turns,turn+2);
        assert.equal(s.score,score);
      }
    }
  }
});

test('翻面后画面道路、实际碰撞、缓坡和菌门点选都在对应的另一侧',async()=>{
  const ordinary=await moor(false),mirror=await moor(true);
  const targets=[
    ['moor',['moor:mushroom-gate'],moorPaths],
    ['craters_edge',['craters_edge:rim','craters_edge:descent'],rimPaths],
    ['crater',['crater:ascent','crater:metal'],[['u','u','craters_edge']]],
  ];
  for(const [room,objects,paths] of targets){
    if(room!=='moor')for(const game of [ordinary,mirror])await game.processInput(room==='crater'?'d':'n');
    const s=ordinary.state,r=mirror.state;
    assert.equal(r.room,room);
    const source=activeSceneLayout(room,s),flipped=activeSceneLayout(room,r);
    const normalRoads=sceneExits(room,s,ordinary.rooms),mirrorRoads=sceneExits(room,r,mirror.rooms);
    for(const [,dir,target] of paths){
      const a=normalRoads.find(e=>e.target===target),b=mirrorRoads.find(e=>e.target===target);
      assert.deepEqual([b.dir,b.x,b.y],[dir,480-a.x,a.y],room+' → '+target);
      assert.ok(findPath(flipped,flipped.spawn,b).length);
    }
    for(const y of [48,99,130,181,229])for(let x=17;x<463;x+=23)
      assert.equal(isBlocked(flipped,480-x,y),isBlocked(source,x,y),room+' '+x+','+y);
    assert.deepEqual(flipped.occluders.map(o=>o.depthY),source.occluders.map(o=>o.depthY));
    for(const [i,mask] of source.occluders.entries())
      assert.deepEqual(flipped.occluders[i].points,mask.points.map(([x,y])=>[480-x,y]));
    for(const id of objects){
      const a=getHotspots(s).find(o=>o.id===id),all=getHotspots(r),b=all.find(o=>o.id===id);
      assert.ok(a&&b,id);
      assert.deepEqual([b.x,b.y],[480-a.x,a.y],id);
      const point=a.pointerShape?{x:480-a.pointerShape.x,y:a.pointerShape.y}:{x:b.x,y:b.y-3};
      assert.equal(pointerTarget(all,point,{padding:3})?.id,id,id);
    }
  }
});

test('旧档荒野的原画脚点保留并在翻面显示于对侧；纸鸟返程从同一扇门前安全落地',async()=>{
  for(const flip of [false,true]){
    const game=await moor(flip),source={room:'moor',x:84.07695242011899,y:33.053992132008645,face:'right'};
    // Ground coordinates from the published T817 crossing, stored in painting space.
    const old=makeVisualSave(game,source);
    const {visual,repositioned}=await restoreVisualSave(game,old),s=game.state;
    assert.equal(repositioned,false);
    const foot=paintedFeet(s,visual),scene=activeSceneLayout('moor',s);
    assert.deepEqual(foot,{x:flip?480-source.x:source.x,y:source.y,face:flip?'left':'right'});
    assert.equal(isBlocked(scene,foot.x,foot.y),false);
    const again=paintedFeet(s,foot);
    assert.ok(Math.abs(again.x-source.x)<1e-9);
    assert.equal(again.y,source.y);
    assert.equal(again.face,source.face);
    const bird=roomArrival(scene,{fromRoom:'japan_bird_air',direction:'out',exits:sceneExits('moor',s,game.rooms)});
    assert.deepEqual([bird.x,bird.y,bird.face],[flip?163:317,105,flip?'right':'left']);
    assert.ok(!isBlocked(scene,bird.x,bird.y));
    assert.ok(findPath(scene,bird,foot).length);
  }
});

test('从弯道和荒野每个入口直点其余路口，转角之间整段都容得下脚步',async()=>{
  for(const flip of [false,true]){
    const {state,rooms}=await moor(flip);
    for(const room of ['the_bend','moor']){
      const scene=activeSceneLayout(room,state);
      const roads=sceneExits(room,state,rooms).filter(r=>!r.interactionOnly);
      for(const from of roads){
        const foot=roomArrival(scene,{fromRoom:from.target,direction:from.dir,exits:roads});
        for(const to of roads){
          if(from===to)continue;
          const path=findPath(scene,foot,to);
          const label=[room,from.dir,to.dir].join(' ');
          assert.ok(path.length>=2,label);
          for(let i=1;i<path.length;i++){
            const [x,y]=path[i-1],[endX,endY]=path[i];
            const samples=Math.ceil(Math.hypot(endX-x,endY-y)*16);
            for(let j=1;j<samples;j++){
              assert.ok(!isBlocked(scene,x+(endX-x)*j/samples,y+(endY-y)*j/samples),label);
            }
          }
        }
      }
    }
  }
});

test('在荒野试探水雾和香蒲不会花掉白门的开放时间',async()=>{
  for(const flip of [false,true]){
    const game=await moor(flip),s=game.state,lines=[];
    game.ui.text=game.ui.system=t=>lines.push(t);
    const before=[s.turns,s.cnt('vertex_shadow_tick')];
    for(const dir of ['s','se','sw',flip?'w':'e',flip?'nw':'ne']){
      lines.length=0;
      await game.processInput(dir);
      assert.equal(s.room,'moor');
      assert.match(lines.join(' '),dir.startsWith('s')?/河水/:/香蒲/);
      assert.deepEqual([s.turns,s.cnt('vertex_shadow_tick')],before);
    }
  }
});

test('追到水边只耗一拍，影尖移出以后不留下点选区，锁住的门和影尖各自可点',async()=>{
  for(const flip of [false,true]){
    const game=await moor(flip),s=game.state,lines=[];
    game.ui.text=game.ui.system=t=>lines.push(t);
    const shade=()=>getHotspots(s).find(o=>o.id==='moor:shadow');
    s.setCnt('vertex_shadow_tick',135);
    s.clearFlag('vertex_lever_up');
    const probe=async()=>{
      const [x,y]=shade().focusPoint;
      assert.equal(x,flip?196:284);
      assert.equal(pointerTarget(getHotspots(s),{x,y},{padding:3}).id,'moor:shadow');
      const turn=s.turns;
      lines.length=0;
      await game.processInput('follow shadow');
      assert.equal(s.room,'moor');assert.equal(s.turns,turn+1);
    };
    await probe();
    assert.match(lines.join(' '),/不动/);
    assert.equal(s.cnt('vertex_shadow_tick'),135);
    assert.ok(pointerTarget(getHotspots(s),{x:flip?129:351,y:107},{padding:3}).id.includes('gate'));
    s.setFlag('vertex_lever_up');
    s.setCnt('vertex_shadow_tick',142);
    await probe();
    assert.match(lines.join(' '),/河水/);
    assert.equal(s.cnt('vertex_shadow_tick'),143);
    assert.equal(shade(),undefined);
  }
});
