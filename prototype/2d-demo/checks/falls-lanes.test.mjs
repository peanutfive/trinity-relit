import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {buildChapterMap} from '../chapter-map.js';
import {roomArrival} from '../arrivals.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';
import {SCENES,activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {makeVisualSave,restoreVisualSave} from '../save.js';
import {paintedFeet} from '../wabe-reflection.js';
import {isBlocked} from '../world.js';

async function falls(flip){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){}}});
  async function input(cmd){
    lines.length=0;
    await game.processInput(cmd);
    return lines.join('\n');
  }
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(flip)for(const dir of 's se w n u s d e nw n'.split(' '))await input(dir);
  const side=flip?'e':'w';
  await input(side);
  await input('move log');await input('take splinter');
  await input(side);
  assert.equal(game.state.room,'waterfall');
  assert.equal(game.state.flipped,flip);
  return {game,input};
}

function edgeDirs(game,from,to){
  return buildChapterMap({state:game.state,rooms:game.rooms,scenes:SCENES}).edges
    .filter(edge=>edge.from===from&&edge.to===to).map(edge=>edge.direction);
}

test('两面瀑布的三条林路和北石阶都可往返；暗口未发现前没有路牌',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await falls(flip),s=game.state;
    const score=s.score,start=s.turns;
    for(const [dir,target,back] of [
      [flip?'nw':'ne','north_bog',flip?'se':'sw'],
      [flip?'w':'e','south_bog',flip?'e':'w'],
      [flip?'sw':'se','forest_clearing',flip?'ne':'nw'],
      ['n','cemetery','s'],
    ]){
      const roads=sceneExits('waterfall',s,game.rooms);
      assert.ok(!roads.some(r=>r.target==='ice_cavern'));
      assert.deepEqual(roads.filter(r=>r.target===target).map(r=>r.dir),[dir]);
      await input(dir);assert.equal(s.room,target);
      await input(back);assert.equal(s.room,'waterfall');
      assert.deepEqual(edgeDirs(game,'waterfall',target),[dir]);
      assert.deepEqual(edgeDirs(game,target,'waterfall'),[back]);
    }
    await input(flip?'e':'w');await input('examine opening');
    assert.equal(s.room,'waterfall');assert.equal(s.turns,start+8);
    assert.equal(s.score,score);
  }
});

test('观察水幕耗一拍，搜索才显出冰穴；实际来光方向和两次返回均与当前侧一致',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await falls(flip),s=game.state;
    const enter=flip?'e':'w',leave=flip?'w':'e',score=s.score,start=s.turns;
    for(const cmd of ['examine waterfall','look through waterfall','touch waterfall','enter waterfall']){
      await input(cmd);
      assert.equal(s.hasFlag('waterfall_opening_found'),false);
    }
    assert.equal(s.turns,start+4);
    const spray=()=>pointerTarget(getHotspots(s),{x:flip?353:127,y:79});
    assert.equal(resolveInteraction(s,spray()),'search waterfall');
    await input('search waterfall');
    assert.ok(s.hasFlag('waterfall_opening_found'));
    await input('look behind waterfall');
    assert.equal(s.turns,start+6);
    assert.equal(resolveInteraction(s,spray()),enter);
    for(const command of [leave,'out']){
      await input(enter);assert.equal(s.room,'ice_cavern');
      const desc=await input('look');
      assert.match(desc,flip?/west wall|西壁/i:/east wall|东壁/i);
      assert.deepEqual(edgeDirs(game,'ice_cavern','waterfall'),[leave]);
      await input(command);assert.equal(s.room,'waterfall');
      assert.deepEqual(edgeDirs(game,'waterfall','ice_cavern'),[enter]);
    }
    assert.equal(s.turns,start+12);
    assert.equal(s.score,score);
  }
});

test('从未搜索水幕也能从土冢滑入；读档保留洞口，旧断崖存档仍可用 OUT 原路返回',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await falls(flip),s=game.state;
    assert.equal(s.hasFlag('waterfall_opening_found'),false);
    const beforeSlide=game.serialize();
    for(const cmd of ['n','n','n','search bones','take key','s','put key in hole','turn key','d'])await input(cmd);
    assert.equal(s.room,'ice_cavern');
    assert.ok(s.hasFlag('waterfall_opening_found'));
    const cave=activeSceneLayout(s.room,s),roads=sceneExits(s.room,s,game.rooms);
    const feet=roomArrival(cave,{fromRoom:'barrow',direction:'d',exits:roads});
    assert.deepEqual([feet.x,feet.y],[flip?197:283,216]);
    assert.equal(isBlocked(cave,feet.x,feet.y),false);
    const save=makeVisualSave(game,{room:s.room,...paintedFeet(s,feet)});
    const restored=await restoreVisualSave(game,save);
    assert.equal(restored.repositioned,false);
    assert.deepEqual(paintedFeet(game.state,restored.visual),{x:feet.x,y:feet.y,face:feet.face});
    await input('out');assert.equal(game.state.room,'waterfall');
    await input(flip?'e':'w');assert.equal(game.state.room,'ice_cavern');

    // Older cliff-entry saves are in the cave without ever finding the curtain or using the slide.
    beforeSlide.state.room='ice_cavern';
    beforeSlide.state.visited.push('ice_cavern');
    const legacy=makeVisualSave(beforeSlide,{room:'ice_cavern',x:134,y:187,face:'right'});
    await restoreVisualSave(game,legacy);
    assert.equal(game.state.hasFlag('waterfall_opening_found'),false);
    await input('out');assert.equal(game.state.room,'under_cliff');
  }
});

test('轨道白门返程使用门所在岸边；门消失以后，已知的冰穴仍可独立往返',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await falls(flip),s=game.state;
    const enter=flip?'e':'w';
    await input('search waterfall');
    // The full acquisition route is covered by orbit-return. Keep tools and the
    // locked second symbol fixed here to isolate the two different shorelines.
    s.take('spade');s.take('lump');s.setFlag('crater_metal_cooled');
    s.clearFlag('vertex_lever_up');s.setCnt('vertex_shadow_tick',31);
    await input(flip?'nw':'ne');await input('n');await input('enter dish');
    for(let i=0;i<3&&!s.hasFlag('giant_bubble_wrapped');i++)await input('wait');
    assert.ok(s.hasFlag('giant_bubble_wrapped'));
    await input('s');await input(flip?'se':'sw');
    assert.equal(s.room,'waterfall');
    const score=s.score;
    await input('in');assert.equal(s.room,'orbit_space');
    for(let i=0;i<6;i++)await input('wait');
    await input('pop bubble with spade');
    assert.equal(s.room,'waterfall');
    assert.ok(s.hasFlag('waterfall_door_spent'));
    assert.equal(s.score,score);
    const scene=activeSceneLayout(s.room,s);
    const p=roomArrival(scene,{fromRoom:'orbit_space',direction:'out',exits:sceneExits(s.room,s,game.rooms)});
    assert.deepEqual([p.x,p.y],[flip?130:350,180]);
    assert.equal(isBlocked(scene,p.x,p.y),false);
    await input(enter);assert.equal(s.room,'ice_cavern');
    await input('out');assert.equal(s.room,'waterfall');
  }
});
