import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {approachingExit,exitDistance,isSegmentWalkable,pointInPolygon} from '../world.js';
import {flatObstacle,ranchClue,sandApproach,sandForecast,sandTrail,needsSprint} from '../ranch-exploration.js';
import {encounterClue,atEncounterEntrance,canRewindEncounter} from '../ranch-encounter.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {watchTravelBudget} from '../desert-clock.js';

const flat='crossroads_southern_desert',west='junction_western_desert',wall='desert_blockhouse',sand='tower_southern_desert';
async function viaFork(t,target){
  const g=await atTower();
  for(const room of ['south_of_tower','tower_south_highway','tower_far_south_highway'])await go(g,'run s',room,10);
  await go(g,'run w',west,10);
  // Select an existing branch only in the unit fixture. Browser tests start
  // from two real exports produced by the two outcomes of the same command.
  const draw=t.mock.method(Math,'random',()=>target===wall?0:.99);
  await go(g,'run w',target,20);
  draw.mock.restore();
  return g;
}
const route=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);
function approach(s,dir){
  const e=route(s,dir),scene=SCENES[s.room];
  assert.ok(sandTrail(s.room,e));
  assert.ok(pointInPolygon(e.x,e.y,scene.exitPointerPolygons[dir]));
  const p=sandApproach(s.room,e,{x:255,y:185},e);
  assert.ok(p && exitDistance(e,p)>e.radius && exitDistance(e,p)<55,dir);
  assert.ok(isSegmentWalkable(scene,p,e));
  assert.ok(approachingExit(e,p,e));
  assert.equal(sandApproach(s.room,e,p),null);
  return e;
}
test('十字路口南部荒地分清三条长路和五处断路，东返后西行未必回到原地',async t=>{
  const g=await viaFork(t,flat);
  const s=g.state;
  assert.match(ranchClue(s),/东.*东北.*岔口西侧/);
  for(const d of ['nw','w','sw','s','se']){
    const e=route(s,d);
    assert.equal(flatObstacle(flat,e),'路迹消失');
    assert.equal(sandForecast(s,e,false,true),'');
    await go(g,'run '+d,flat,0);
  }
  const start=g.serialize();
  for(const d of ['n','ne','e']){
    const game=await restore(start);
    const e=approach(game.state,d);
    assert.equal(sandForecast(game.state,e,false,false),'步行 7分30秒');
    await go(game,'run '+d,d==='n'?sand:west,20);
    if(d!=='n'){
      assert.match(ranchClue(game.state),/往西.*未必/);
      assert.deepEqual(new Set(route(game.state,'w').possibleTargets),new Set([wall,flat]));
    }
  }
});
test('三条长路赶路须二十拍，戴表才估时，反复探路不耗去剩余时间',async t=>{
  const g=await viaFork(t,flat);
  for(const left of [30,29,26,20,19]){
    while(watchTravelBudget(g.state)>left)await g.processInput('look');
    const s=g.state,original=s.serialize();
    for(const d of ['n','ne','e']){
      const e=approach(s,d);
      assert.equal(needsSprint(s,e),left>=20&&left<30);
      assert.equal(sandForecast(s,e,false,false),left<20?'赶路也来不及':left<30?'只够赶路':'步行 7分30秒');
      assert.equal(sandForecast(s,e,false,true),left<20?'赶路也来不及':left<30?'步行来不及 · 长按跑 5分':'长按跑 5分');
    }
    assert.deepEqual(s.serialize(),original);
  }
  g.state.take('watch');
  assert.equal(sandForecast(g.state,route(g.state,'e'),false,true),'');
  assert.doesNotMatch(ranchClue(g.state),/赶路|分钟/);
});
test('碉堡外向东或东南探路不惊动牧羊犬，折回岔口后向西确定回碉堡',async t=>{
  const g=await viaFork(t,wall);
  for(const dir of ['e','se']){
    const game=await restore(g.serialize()),s=game.state;
    const before=s.serialize();
    assert.match(encounterClue(s),/走鹃.*醒来/);
    const e=approach(s,dir);
    assert.equal(sandForecast(s,e,false,true),'长按跑 2分30秒');
    assert.deepEqual(s.serialize(),before);
    const start=s.turns;
    await game.processInput('run '+dir);
    assert.equal(s.turns,start+10);
    assert.equal(s.room,west);
    assert.equal(s.dead,false);
    assert.equal(roadrunnerView(s).birdRoom,wall);
    assert.equal(roadrunnerView(s).visible,false);
    for(let i=1;i<=3;i++){
      await game.processInput('look');
      assert.equal(roadrunnerView(s).visible,i===3);
    }
    assert.equal(route(s,'w').target,wall);
    assert.equal(route(s,'w').possibleTargets,undefined);
  }
});

const snap=g=>{
  const room=g.state.room,[x,y]=SCENES[room].spawn;
  return makeVisualSave(g,{room,x,y,face:'left'});
};
async function beforeDog(fromWest){
  const g=await atTower();
  const path=fromWest?['run s','run s','run s','run w']:['run sw','run sw','run sw'];
  for(const cmd of path)await g.processInput(cmd);
  assert.equal(g.state.room,fromWest?west:'tower_desert_crossroads');
  return g;
}

test('离开碉堡走南或西，三条归路均指向碉堡，走鹃留下三拍后追上',async()=>{
  const g=await beforeDog(false);
  await go(g,'run sw',wall,10);
  for(const d of ['s','w']){
    const game=await restore(g.serialize());
    const e=approach(game.state,d);
    assert.equal(e.target,flat);
    const before=game.state.turns;
    await game.processInput('run '+d);
    assert.equal(game.state.room,flat);
    assert.equal(game.state.turns,before+10);
    assert.match(ranchClue(game.state),/北、东北和东.*牧羊犬/);
    for(const back of ['n','ne','e'])assert.equal(approach(game.state,back).target,wall);
    for(let i=0;i<=3;i++){
      if(i)await game.processInput('look');
      assert.equal(roadrunnerView(game.state).visible,i===3);
    }
  }
});

test('由岔口西侧赶路或步行抵达，惊犬可回实际入口，不能混用错拍存档',async()=>{
  const before=await beforeDog(true);
  const origin=snap(before);
  assert.equal(atEncounterEntrance(origin.engine.state),true);
  for(const cmd of ['run nw','nw']){
    const g=await restore(before.serialize());
    await go(g,cmd,wall,cmd==='nw'?30:20);
    const packet={...snap(g),encounterDeparture:origin};
    assert.deepEqual(parseVisualSave(packet).encounterDeparture,origin);
    const wrong=structuredClone(packet);
    wrong.encounterDeparture.engine.state.turns++;
    assert.throws(()=>parseVisualSave(wrong));
    await g.processInput('examine dog');
    assert.ok(g.state.dead && canRewindEncounter(origin.engine.state,g.state));
    await g.deserialize(packet.engine);
    await g.processInput('run se');
    assert.equal(g.state.room,west);
    assert.equal(canRewindEncounter(origin.engine.state,g.state),false);
  }
});

test('由两个真实入口绕行南部荒地，鸟尚未追上和重访惊犬都保留来路，撤犬后清理',async()=>{
  for(const fromWest of [true,false]){
    const g=await beforeDog(fromWest),origin=snap(g);
    await go(g,fromWest?'run nw':'run sw',wall,fromWest?20:10);
    await g.processInput('run s');
    const away={...snap(g),encounterDeparture:origin};
    assert.deepEqual(parseVisualSave(away).encounterDeparture,origin);
    const wrong=structuredClone(away);
    wrong.engine.state.counters.southern_flat_from_blockhouse=0;
    assert.throws(()=>parseVisualSave(wrong));
    const early=await restore(away.engine);
    await early.processInput('run ne');
    assert.ok(early.state.dead && canRewindEncounter(origin.engine.state,early.state));
    while(watchTravelBudget(g.state)>26)await g.processInput('look');
    assert.equal(canRewindEncounter(origin.engine.state,g.state),true);
    await go(g,'run e',wall,20);
    assert.equal(canRewindEncounter(origin.engine.state,g.state),false);
  }
});
