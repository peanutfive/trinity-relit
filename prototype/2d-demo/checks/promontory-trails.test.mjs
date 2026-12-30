import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {buildChapterMap} from '../chapter-map.js';
import {roomArrival} from '../arrivals.js';
import {SCENES,activeSceneLayout,sceneExits} from '../scene-manifest.js';
import {giantFilmView} from '../promontory-film.js';
import {paintedFeet} from '../wabe-reflection.js';
import {makeVisualSave,restoreVisualSave} from '../save.js';
import {findPath,isBlocked} from '../world.js';

async function fromBrink(flip){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){}}});
  const input=async command=>{lines.length=0;await game.processInput(command);return lines.join('\n');};
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(flip)for(const dir of 's se w n u s d e nw n'.split(' '))await input(dir);
  await input(flip?'nw':'ne');await input(flip?'e':'w');
  assert.equal(game.state.room,'chasms_brink');
  const exit=sceneExits('chasms_brink',game.state,game.rooms).find(e=>e.target==='promontory');
  assert.deepEqual([exit.dir,exit.x,exit.y],[flip?'ne':'nw',44,16]);
  await input(exit.dir);
  assert.equal(game.state.room,'promontory');
  return {game,input};
}

test('深渊近岸固定画面的西北口接岬角；归路随岬角翻面，走南口可往返北沼',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await fromBrink(flip),s=game.state;
    const scene=activeSceneLayout(s.room,s),roads=sceneExits(s.room,s,game.rooms);
    const dir=flip?'sw':'se',back=flip?'ne':'nw';
    const brink=roads.find(e=>e.target==='chasms_brink'),south=roads.find(e=>e.target==='north_bog');
    assert.deepEqual([brink.dir,brink.x,brink.y],[dir,flip?16:464,265]);
    assert.deepEqual([south.dir,south.x,south.y],['s',flip?246:234,275]);
    const feet=roomArrival(scene,{fromRoom:'chasms_brink',direction:back,exits:roads});
    assert.ok(feet.matched && feet.entrance===dir);
    assert.equal(isBlocked(scene,feet.x,feet.y),false);
    const start=s.turns,score=s.score;
    for(const d of ['n','ne','e','se','sw','w','nw','u','d'].filter(d=>d!==dir)){
      await input(d);
      assert.equal(s.room,'promontory');
      assert.equal(s.turns,start,d);
    }
    for(const [go,target,reverse] of [['s','north_bog','n'],[dir,'chasms_brink',back]]){
      await input(go);assert.equal(s.room,target);
      await input(reverse);assert.equal(s.room,'promontory');
      const map=buildChapterMap({state:s,rooms:game.rooms,scenes:SCENES});
      assert.deepEqual(map.edges.filter(e=>e.from==='promontory'&&e.to===target).map(e=>e.direction),[go]);
    }
    assert.equal(s.turns,start+4);
    assert.equal(s.score,score);
  }
});

test('两面的男孩、耳机、碟子具有独立触点；鞋底挡路，碟边脚点与碟内状态可随存档恢复',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await fromBrink(flip),s=game.state,scene=activeSceneLayout(s.room,s);
    const x=normal=>flip?480-normal:normal;
    const spots=getHotspots(s);
    for(const [id,cx,cy] of [['boy',190,114],['headphones',157,79],['dish',132,171]]){
      const target=pointerTarget(spots,{x:x(cx),y:cy},{padding:8});
      assert.equal(target?.id,'promontory:'+id);
      assert.equal(target.actions[0].command,'examine '+id);
    }
    for(const [px,py] of [[155,170],[240,174],[125,177]])assert.ok(isBlocked(scene,x(px),py));
    for(const [px,py] of [[260,191],[149,190]])assert.ok(findPath(scene,scene.spawn,{x:x(px),y:py}).length);
    await input('enter dish');
    const packet=makeVisualSave(game,{room:s.room,x:149,y:190,face:'up'});
    const restored=await restoreVisualSave(game,packet);
    assert.equal(restored.repositioned,false);
    assert.deepEqual(paintedFeet(game.state,restored.visual),{x:x(149),y:190,face:'up'});
    assert.equal(giantFilmView(game.state).inDish,true);
    await input('exit dish');
    assert.equal(giantFilmView(game.state).inDish,false);
  }
});

test('抵达后先观察零、一或两拍再入碟，后续还需两、一或零拍；裹膜能走到瀑布',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await fromBrink(flip),first=game.serialize();
    for(const delay of [0,1,2]){
      await game.deserialize(structuredClone(first));
      const s=game.state,turn=s.turns,score=s.score;
      for(const c of ['examine boy','examine dish'].slice(0,delay))await input(c);
      await input('enter dish');
      for(let i=0;i<2-delay;i++){
        assert.ok(giantFilmView(s).inDish);
        assert.equal(giantFilmView(s).wrapped,false);
        const before=s.turns;
        await input('wait');
        assert.equal(s.turns,before+1);
      }
      assert.ok(giantFilmView(s).wrapped);
      assert.equal(giantFilmView(s).inDish,false);
      assert.equal(s.turns,turn+3);
      assert.equal(s.score,score);
      await input('s');assert.equal(s.room,'north_bog');
      await input(flip?'se':'sw');assert.equal(s.room,'waterfall');
      assert.equal(giantFilmView(s).age,2);
      for(const age of [3,4]){
        await input('wait');assert.equal(giantFilmView(s).age,age);
        assert.equal(giantFilmView(s).wrapped,age===3);
      }
    }
  }
});

test('碟外光看完整个周期不会沾膜，提前出碟也不会在男孩下一次蘸棒时裹膜',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await fromBrink(flip),s=game.state;
    const start=s.turns;
    assert.match(await input('look in dish'),/swimming pool|游泳池/i);
    assert.match(await input('examine boy'),/四十英尺|forty feet/i);
    assert.match(await input('examine headphones'),/四英尺|four feet/i);
    assert.equal(s.turns,start+3);
    assert.equal(giantFilmView(s).wrapped,false);
    await input('enter dish');assert.ok(giantFilmView(s).inDish);
    await input('exit dish');await input('wait');
    assert.equal(giantFilmView(s).wrapped,false);
    assert.equal(giantFilmView(s).inDish,false);
    assert.equal(s.turns,start+6);
  }
});

test('裸 IN/OUT 不拨动节拍，碟中尝试走路会过去一拍，及时离碟仍可走南路',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await fromBrink(flip),s=game.state,start=s.turns;
    await input('in');assert.ok(giantFilmView(s).inDish);
    assert.equal(s.turns,start);
    await input('s');assert.equal(s.room,'promontory');
    assert.equal(s.turns,start+1);assert.ok(giantFilmView(s).inDish);
    await input('out');assert.equal(giantFilmView(s).inDish,false);
    assert.equal(s.turns,start+1);
    await input('s');assert.equal(s.room,'north_bog');
    assert.equal(giantFilmView(s).wrapped,false);
  }
});
