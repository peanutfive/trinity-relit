import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {woodMotion,woodContact} from '../wood-shadow-art.js';
import {keyboardInteraction} from '../interaction-context.js';
import {woodShadow} from '../wood-shadow.js';
import {roomArrival} from '../arrivals.js';
import {activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {exitDistance,findPath,isBlocked} from '../world.js';

async function inWoods(room,reflected=false){
  const lines=[];
  const engine=createPrologueSession({ui:{
    text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){},
  }});
  async function input(cmd){
    lines.length=0;
    await engine.processInput(cmd);
    return lines.join('\n');
  }
  await engine.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(reflected)for(const dir of 's se w n u s d e nw n'.split(' '))await input(dir);
  const s=engine.state;
  assert.equal(s.flipped,reflected);
  const entry={forest_clearing:reflected?'se':'sw',south_bog:reflected?'e':'w',the_bend:reflected?'w':'e'};
  if(entry[room])await input(entry[room]);
  assert.equal(s.room,room);
  return {engine,s,input,shadow:()=>getHotspots(engine.state).find(o=>o.id===engine.state.room+':shadow')};
}

test('林间等候停在可见的变化；最后一拍跟到南沼时只播到达地的反馈',async()=>{
  const {engine,s,input,shadow}=await inWoods('forest_clearing');
  s.setCnt('vertex_shadow_tick',167);
  const start=s.turns,score=s.score;
  assert.equal(shadow(),undefined);
  await input('examine shadow');
  assert.equal(s.turns,start);
  const first=await input('wait');
  assert.equal(s.cnt('vertex_shadow_tick'),0);
  assert.equal(s.turns,start+2);
  assert.match(first,/地平线[\s\S]*影子.{0,10}边缘/);
  for(const next of [3,7,8,12,13,16,18]){
    await input('wait');
    assert.equal(s.cnt('vertex_shadow_tick'),next);
  }
  const turns=s.turns;
  assert.ok(shadow());
  await input('examine tip');
  assert.equal(s.turns,turns);
  const arrived=await input('follow shadow');
  assert.equal(s.room,'south_bog');
  assert.equal(s.turns,turns+1);
  assert.equal(s.cnt('vertex_shadow_tick'),19);
  assert.match(arrived,/北/);
  assert.doesNotMatch(arrived,/影子.{0,12}消失/);
  assert.equal(shadow()?.id,'south_bog:shadow');
  const save=engine.serialize();
  await input('follow shadow');
  assert.equal(s.room,'north_bog');
  assert.equal(s.score,score);
  await engine.deserialize(structuredClone(save));
  assert.equal(engine.state.room,'south_bog');
  assert.equal(engine.state.cnt('vertex_shadow_tick'),19);
  assert.equal(shadow()?.id,'south_bog:shadow');
});

test('弯道两面循影都绕过水到深渊边；普通方向受阻，影带转南那一拍不打断等候',async()=>{
  for(const reflected of [false,true]){
    const {engine,s,input,shadow}=await inWoods('the_bend',reflected);
    const toward=reflected?/西南|southwest/i:/东南|southeast/i;
    s.setCnt('vertex_shadow_tick',128);
    assert.ok(shadow());
    const start=s.turns,score=s.score;
    await input(reflected?'sw':'se');
    assert.equal(s.room,'the_bend');
    assert.equal(s.turns,start);
    assert.match(await input('examine shadow'),toward);
    assert.equal(s.turns,start+1);
    const route=woodShadow(s).dir;
    assert.equal(route,reflected?'ne':'nw');
    assert.match(await input('follow shadow'),toward);
    assert.equal(s.room,'chasms_brink');
    assert.equal(s.turns,start+2);
    assert.equal(s.score,score);
    assert.equal(shadow(),undefined);
    const scene=activeSceneLayout(s.room,s);
    const exits=sceneExits(s.room,s,engine.rooms);
    const feet=roomArrival(scene,{fromRoom:'the_bend',direction:route,exits});
    assert.equal(feet.matched,true);
    assert.equal(feet.entrance,exits.find(o=>o.target==='the_bend').dir);
    assert.ok(!isBlocked(scene,feet.x,feet.y));
    assert.ok(exits.every(exit=>exitDistance(exit,feet)>exit.radius));

    await input(feet.entrance);
    assert.equal(s.room,'the_bend');
    s.setCnt('vertex_shadow_tick',129);
    const then=s.turns;
    await input('wait');
    assert.equal(s.turns,then+4);
    assert.equal(s.cnt('vertex_shadow_tick'),133);
    assert.match(await input('examine shadow'),/向南|south(?:ward)?\b/i);
    await input('follow shadow');
    assert.equal(s.room,'the_river');
    assert.equal(s.turns,then+6);
    assert.equal(s.score,score);
  }
});

test('南沼影带转向依照朝向，定住后跟随原地停步，越过可见范围时观察免费',async()=>{
  for(const flip of [false,true]){
    const {s,input}=await inWoods('south_bog',flip);
    s.setCnt('vertex_shadow_tick',39);
    const start=s.turns,score=s.score;
    assert.match(await input('examine shadow'),flip?/西北|northwest/i:/东北|northeast/i);
    await input('follow shadow');
    assert.equal(s.room,'chasms_brink');
    assert.equal(s.turns,start+2);
    assert.equal(s.score,score);
  }
  const {s,input,shadow}=await inWoods('south_bog');
  s.setCnt('vertex_shadow_tick',44);
  s.clearFlag('vertex_lever_up');
  const start=s.turns;
  assert.ok(shadow());
  await input('examine point');
  assert.equal(s.turns,start);
  assert.match(await input('examine shadow'),/静止|静静|不动|motionless/i);
  await input('follow shadow');
  await input('wait');
  assert.equal(s.turns,start+6);
  assert.equal(s.room,'south_bog');
  assert.equal(s.cnt('vertex_shadow_tick'),44);
  s.setFlag('vertex_lever_up');
  await input('look');
  assert.equal(shadow(),undefined);
  await input('examine shadow');
  assert.equal(s.turns,start+7);
  await input('follow shadow');
  assert.equal(s.turns,start+8);
  assert.equal(s.room,'south_bog');
});

test('两面每个影点均可走近和点中，南沼影子扫过木头时仍可明确选木',async()=>{
  for(const flip of [false,true]){
    for(const [room,first,last] of [['forest_clearing',0,18],['south_bog',19,44],['the_bend',123,148]]){
      const {s,input}=await inWoods(room,flip),scene=activeSceneLayout(room,s);
      for(let tick=first;tick<=last;tick++){
        s.setCnt('vertex_shadow_tick',tick);
        const spots=getHotspots(s),shade=spots.find(o=>o.id===room+':shadow');
        const label=room+' '+(flip?'翻面':'正面')+' 第'+tick+'刻';
        assert.ok(findPath(scene,scene.spawn,shade).length,label);
        assert.equal(nearbyTarget(spots,{x:shade.x,y:shade.y,face:'up'})?.id,shade.id,label);
        assert.equal(pointerTarget(spots,shade,{padding:10})?.id,shade.id,label);
      }
      if(room!=='south_bog')continue;
      const point={x:flip?188:292,y:129};
      for(const id of ['south_bog:log','south_bog:heap']){
        if(id==='south_bog:heap')await input('move log');
        for(const tick of [39,40]){
          s.setCnt('vertex_shadow_tick',tick);
          const spots=getHotspots(s);
          for(const padding of [0,10]){
            assert.equal(pointerTarget(spots,point,{padding})?.id,id);
            if(id==='south_bog:heap'){
              const splinter=spots.find(o=>o.itemId==='splinter');
              assert.equal(pointerTarget(spots,{x:splinter.x,y:splinter.y-8},{padding})?.id,splinter.id);
            }
          }
        }
      }
    }
  }
});

test('提前收起弯道对白，触点随可见的长影移动，寻路终点不随动画漂移',async()=>{
  for(const flip of [false,true]){
    const {s,input,shadow}=await inWoods('the_bend',flip);
    s.setCnt('vertex_shadow_tick',123);
    const before=structuredClone(s.serialize()),old=shadow();
    await input('wait');
    const motion=woodMotion(before,s,10),target=shadow();
    assert.equal(keyboardInteraction(s,target).hint,'细看长影');
    const early=woodContact(s,target,10.025,motion);
    assert.equal(early.x,target.x);
    assert.equal(early.y,target.y);
    assert.equal(pointerTarget([early],old)?.id,target.id);
    assert.equal(pointerTarget([early],target),undefined);
    const settled=woodContact(s,target,10.6,motion);
    assert.equal(pointerTarget([settled],old),undefined);
    assert.equal(pointerTarget([settled],target)?.id,target.id);
  }
});
