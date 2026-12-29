import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {approachingExit,exitDistance,findPath,isBlocked} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {createPrologueSession} from '../engine-adapter.js';

const hills='southern_foothills',dirt='southern_dirt_road',flat='highway_eastern_desert';

function checkLanding(from,direction,to,entrance,exits){
  const scene=SCENES[to],landing=roomArrival(scene,{fromRoom:from,direction,exits});
  const entry=exits.find(e=>e.dir===entrance);
  assert.ok(entry?.target===from||entry?.possibleTargets?.includes(from));
  assert.equal(landing.entrance,entrance);assert.ok(landing.matched);
  assert.ok(exitDistance(entry,landing)<60);
  assert.ok(exits.every(e=>exitDistance(e,landing)>e.radius+7));
  assert.deepEqual(findPath(scene,landing,scene.spawn).at(-1),scene.spawn);
  assert.deepEqual(findPath(scene,landing,entry).at(-1),[entry.x,entry.y]);
}

test('南部山麓四条来路、南与西南回程和西侧的两种实际目的地均落在真实路口',()=>{
  for(const [from,direction,entrance] of [[flat,'se','nw'],[flat,'e','w'],[dirt,'e','w'],[dirt,'ne','sw']]){
    const state=new GameState();state.chapter='desert';state.room=from;
    const inbound=DESERT_ROOMS[from].exits(state)[direction];
    inbound.act(state,undefined,hills);state.room=hills;
    const exits=sceneExits(hills,state);
    checkLanding(from,direction,hills,entrance,exits);
    for(const [dir,to,actualReturn] of [['s',dirt,'ne'],['sw',dirt,'ne'],['w',flat,'se'],['w',dirt,'e']]){
      const exit=exits.find(e=>e.dir===dir);
      assert.ok((exit.possibleTargets??[exit.target]).includes(to));
      checkLanding(hills,dir,to,actualReturn,SCENES[to].exits);
    }
  }
});

test('三处陡坡都能从山脚走近并退回，角色不能越过山脊或穿过近景草丛',()=>{
  const state=new GameState();state.chapter='desert';state.room=dirt;
  DESERT_ROOMS[dirt].exits(state).e.act(state);state.room=hills;
  const scene=SCENES[hills],exits=sceneExits(hills,state);
  for(const [dir,dx,dy] of [['ne',1,-1],['e',1,0],['se',1,-.4]]){
    const exit=exits.find(e=>e.dir===dir),step={x:exit.x-dx,y:exit.y-dy};
    assert.ok(exit.locked);
    assert.deepEqual(findPath(scene,scene.spawn,exit).at(-1),[exit.x,exit.y]);
    assert.ok(!isBlocked(scene,step.x,step.y));
    assert.ok(approachingExit(exit,step,exit));
    assert.equal(approachingExit(exit,exit,step),false);
  }
  const southeast=exits.find(e=>e.dir==='se');
  assert.ok(approachingExit(southeast,{x:385,y:224},{x:387,y:223}));
  const flatArrival=scene.sourceArrivals[flat];
  assert.ok(exitDistance(exits.find(e=>e.dir==='w'),flatArrival) <
    Math.hypot(flatArrival.x-scene.exitAnchors.nw[0],flatArrival.y-scene.exitAnchors.nw[1]));
  for(const [x,y] of [[314,151],[406,175],[445,61],[29,263],[440,245]])assert.ok(isBlocked(scene,x,y));
});

test('远塔、近处斜坡与远山沿实际轮廓分别点选，地面观察不会误触陡坡',()=>{
  const scene=SCENES[hills];
  for(const [noun,x,y] of [['tower',24,141],['foothills',373,142],['mountains',418,56]]){
    const target=pointerTarget(scene.objects,{x,y});
    assert.equal(target?.id,hills+':'+noun);
    assert.equal(nearbyTarget(scene.objects,{...target,face:'up'})?.id,target.id);
    assert.ok(Object.values(scene.exitAnchors).every(([a,b])=>Math.hypot(target.x-a,target.y-b)>17));
    assert.deepEqual(findPath(scene,scene.spawn,target).at(-1),[target.x,target.y]);
  }
  for(const [x,y] of Object.values(scene.exitAnchors))assert.ok(!pointerTarget(scene.objects,{x,y}));
});

test('两座山麓的F与点选均先观察，接着可在坡脚主动攀爬一次',async()=>{
  const engine=createPrologueSession();await engine.activateChapter('desert');
  const lines=[];engine.ui.text=t=>lines.push(t);
  for(const [id,point] of [[hills,{x:373,y:142}],['tower_eastern_foothills',{x:382,y:132}]]){
    engine.state.room=id;
    const objects=SCENES[id].objects,slope=pointerTarget(objects,point);
    assert.equal(slope?.id,id+':foothills');
    assert.equal(nearbyTarget(objects,{...slope,face:'up'}).id,slope.id);
    assert.equal(resolveInteraction(engine.state,slope,{}),'examine foothills');
    const climb=slope.actions.find(a=>a.id==='foothills-climb');
    assert.deepEqual(climb,{id:'foothills-climb',label:'试着攀爬',command:'climb foothills'});
    const before=engine.state.turns;
    await engine.processInput(slope.actions[0].command);await engine.processInput(climb.command);
    assert.equal(engine.state.room,id);assert.equal(engine.state.turns,before+2);
    assert.match(lines.at(-1),/山坡又陡又崎岖/);
    assert.ok(objects.filter(o=>o.id!==slope.id).every(o=>!o.actions?.some(a=>a.id===climb.id)));
  }
});

test('东南岩坡的上口和下缘都会落石，横过坡脚或退开不触发',()=>{
  const s=new GameState();s.chapter='desert';s.room=hills;s.setCnt('southern_foothills_origin',2);
  const scene=SCENES[hills],rock=sceneExits(hills,s).find(e=>e.dir==='se');
  assert.ok(rock.locked);
  for(const dy of [-1,1]){
    let p={x:368,y:232},hit=false;
    for(let i=0;i<16;i++){
      const next={x:p.x+1,y:p.y+dy};
      assert.ok(!isBlocked(scene,next.x,next.y));
      if(approachingExit(rock,p,next)){
        assert.ok(!approachingExit(rock,next,p));
        hit=true;break;
      }
      p=next;
    }
    assert.ok(hit);
  }
  assert.ok(!approachingExit(rock,{x:379,y:231},{x:379,y:232}));
  assert.ok(!approachingExit({...rock,locked:false},{x:371,y:231},{x:372,y:232}));
  assert.ok(isBlocked(scene,390,247));
});
