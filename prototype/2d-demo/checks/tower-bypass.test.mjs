import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {positionWaterTarget} from '../ranch-actions.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {ranchClue,sandApproach,sandForecast,trailTime} from '../ranch-exploration.js';
import {enterSouthernDesert} from '../south-desert-story.js';
import {canRewindEncounter} from '../ranch-encounter.js';
import {wallGlimpse} from '../blockhouse-art.js';
import {roadrunnerView} from '../roadrunner-story.js';

const crossing='tower_desert_crossroads',highway='tower_southwest_road',flank='sw_of_tower';
const wall='desert_blockhouse',sand='tower_southern_desert';
const route=(s,dir)=>sceneExits(s.room,s).find(e=>e.dir===dir);
function at(room,left){
  const s=new GameState();
  s.chapter='desert';s.room=room;s.wear('watch');
  s.setCnt('desert_clock_arrival_turn',200);s.turns=324-left;
  return s;
}

test('南面荒地同一条东南车辙，路牌与提示必须认来路',()=>{
  for(const origin of [crossing,flank,wall,highway]){
    const s=at(sand,20);
    enterSouthernDesert(origin).act(s);
    const se=route(s,'se'),short=origin===crossing||origin===flank;
    const before=s.serialize();
    assert.equal(se.target,short?crossing:origin);
    assert.equal(sandForecast(s,se,false,false),short?'15秒':'只够赶路');
    assert.equal(sandForecast(s,se,true,true),short?'15秒':'长按跑 5分');
    assert.match(ranchClue(s),short?/十字路口.*15秒/:origin===wall?/碉堡.*五分钟/:/西南公路.*五分钟/);
    assert.deepEqual(s.serialize(),before);
    s.turns++;
    assert.equal(trailTime(s,se,true),short?'15秒':'赶路也来不及');
  }
});

test('贴墙绕路与正北穿过荒地分别计时，折返预判也包含绕墙的一拍',()=>{
  const s=at(wall,21),corner=route(s,'nw'),north=route(s,'n');
  assert.equal(corner.target,north.target);
  assert.equal(sandForecast(s,corner,false,false),'15秒');
  assert.equal(sandForecast(s,north,true,false),'跑 2分30秒');
  s.turns++;
  assert.match(sandForecast(s,corner,false,true),/来不及折返/);
  delete s.counters.desert_clock_arrival_turn;
  assert.equal(sandForecast(s,corner,false,true),'');
});

test('东北公路与塔西南的北向土路远点先靠近，近点再出发，按段预告时间',()=>{
  for(const [room,dir,left,clue] of [[crossing,'ne',29,/三段/],[highway,'ne',19,/赶不到塔底/],
    [flank,'ne',9,/不够/],[flank,'n',9,/塔西/]]){
    const s=at(room,left),e=route(s,dir);
    const approach=sandApproach(room,e,{x:202,y:202});
    assert.ok(Math.abs(Math.hypot(approach.x-e.x,approach.y-e.y)-26)<.001);
    assert.equal(sandApproach(room,e,approach),null);
    assert.match(ranchClue(s),clue);
    assert.equal(trailTime(s,e,true),left<10?'赶路也来不及':'跑 2分30秒');
  }
});

test('两个斜坡的路心按 F 与触摸路面命中同一对象，电线杆保留自己的落点',()=>{
  for(const [room,x,y,px,py,tx,ty] of [[highway,260,176,187,198,278,129],[flank,286,162,165,186,305,128]]){
    const objects=getHotspots(at(room,40)).map(o=>positionWaterTarget(o,{x,y}));
    assert.equal(pointerTarget(objects,{x:px,y:py})?.id,room+':road');
    assert.equal(pointerTarget(objects,{x:tx,y:ty})?.id,room+':lines');
    for(const face of ['left','right','up','down']){
      assert.equal(nearbyTarget(objects,{x,y,face})?.id,room+':road');
    }
  }
});

test('公路贯穿观察点，站到山景和线缆落点时 F 仍然对准原物',()=>{
  const s=at(flank,40);
  s.take('binoculars');
  for(const heldItem of [null,'binoculars']){
    for(const [x,y,noun] of [[308,148,'mountains'],[276,164,'lines'],[286,162,'road']]){
      const objects=getHotspots(s,{heldItem}).map(o=>positionWaterTarget(o,{x,y}));
      for(const face of ['up','right','down','left']){
        const hit=nearbyTarget(objects,{x,y,face});
        assert.equal(hit?.id,flank+':'+noun);
        assert.equal(hit.actions[0].command.includes('binoculars'),!!heldItem);
      }
    }
  }
});

async function earlyWall(){
  const g=await atTower();
  for(const room of [flank,highway,crossing])await go(g,'run sw',room,10);
  const snap=()=>{
    const room=g.state.room,[x,y]=SCENES[room].spawn;
    return makeVisualSave(g,{room,x,y,face:'left'});
  };
  const origin=snap();
  await go(g,'run sw',wall,10);
  return {g,origin,snap};
}

test('西北绕墙短暂回望走鹃，分离及追上都能重读，惊犬后可回到最初路口',async()=>{
  const {g,origin,snap}=await earlyWall();
  const before={room:wall,turns:g.state.turns,visual:{hotspots:getHotspots(g.state)}};
  await g.processInput('nw');
  assert.equal(g.state.room,sand);
  assert.equal(wallGlimpse(before,g.state)?.kind,'companion_bird');
  assert.equal(roadrunnerView(g.state).visible,false);
  assert.match(ranchClue(g.state),/没跟上来/);
  const away={...snap(),encounterDeparture:origin};
  assert.deepEqual(parseVisualSave(away).encounterDeparture,origin);
  const wrong=structuredClone(away);
  wrong.engine.state.counters.southern_desert_origin=2;
  assert.throws(()=>parseVisualSave(wrong));
  for(const cmd of ['examine dirt road','examine tower','examine mountains']){
    await g.processInput(cmd);
    assert.equal(wallGlimpse(before,g.state),null);
  }
  assert.ok(roadrunnerView(g.state).visible);
  assert.deepEqual(parseVisualSave({...snap(),encounterDeparture:origin}).encounterDeparture,origin);
  await g.deserialize(away.engine);
  await g.processInput('run se');
  assert.equal(g.state.turns-origin.engine.state.turns,30);
  assert.ok(g.state.dead && canRewindEncounter(origin.engine.state,g.state));
});

test('穿过荒地的长路不播放绕墙近景，转去其他地点清除遭遇返回点',async()=>{
  const {g,origin}=await earlyWall();
  const before={room:wall,turns:g.state.turns,visual:{hotspots:getHotspots(g.state)}};
  await g.processInput('run n');
  assert.equal(g.state.room,sand);
  assert.equal(g.state.turns-before.turns,10);
  assert.equal(roadrunnerView(g.state).birdRoom,wall);
  assert.equal(wallGlimpse(before,g.state),null);
  assert.ok(canRewindEncounter(origin.engine.state,g.state));
  await go(g,'run ne','west_of_tower',20);
  assert.equal(canRewindEncounter(origin.engine.state,g.state),false);
});
