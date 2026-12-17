import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {riverEndingResult,riverEndingLead} from '../river-ending-story.js';
import {SHED_ENDING} from '../shed-choice.js';
import {shedChoices,ROADSIDE_SHED as shed} from '../roadside-shed-story.js';
import {buildChapterMap} from '../chapter-map.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {shedDisplayTurn,shedView} from '../shed-clock.js';

async function fromCorner(n){
  const g=await atTower();
  for(let k=0;k<3;k++)await g.processInput('run s');
  const start=g.state.counters.desert_clock_arrival_turn;
  while(g.state.turns<start+n-10)await g.processInput('look');
  await g.processInput('run s');
  assert.equal(g.state.turns,start+n);assert.equal(g.state.room,shed);
  return g;
}
async function say(g,cmd){
  const lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(cmd);
  return lines.join(' ');
}

test('入口人影只在门内有人时能选中，初见引文只读一次，离去后仍能看掩体',async()=>{
  const g=await fromCorner(81);
  const target=game=>pointerTarget(getHotspots(game.state),{x:405,y:122})?.actions[0].command;
  const start=g.state.turns;
  assert.equal(target(g),'examine shelter');
  assert.match(await say(g,'examine thin man'),/can't see that/);
  assert.match(await say(g,'listen to thin man'),/can't hear that/);
  assert.equal(g.state.turns,start);
  assert.match(await say(g,'look'),/steps into view/);
  assert.equal(target(g),'examine thin man');
  assert.equal(nearbyTarget(getHotspots(g.state),{x:395,y:154,face:'up'})?.label,'入口人影');
  assert.match(await say(g,'查看瘦男人'),/clock myself.*Whitman.*haggard/s);
  assert.equal(g.state.turns,start+1);
  const r=await restore(g.serialize());
  const repeated=await say(r,'examine man');
  assert.doesNotMatch(repeated,/Whitman/);
  assert.match(repeated,/haggard.*sky/s);
  assert.match(await say(r,'听瘦男人'),/silent.*his watch/s);
  assert.match(await say(r,'examine pipe'),/unusual.*pipe/s);
  assert.match(await say(r,'listen to man'),/silent.*disappears/s);
  assert.equal(target(r),'examine shelter');
  assert.deepEqual(shedChoices(r.state,'examine thin man'),[]);
  for(const cmd of ['examine thin man','talk to thin man','listen to thin man'])
    assert.match(await say(r,cmd),/gone now/);
  assert.equal(r.state.turns,start+5);
  assert.match(await say(r,'examine man'),/steering wheels/);
  while(r.state.turns<start+17)await say(r,'look');
  assert.equal(target(r),'examine thin man');
  assert.doesNotMatch(await say(r,'examine thin man'),/Whitman/);
  assert.equal(r.state.turns,start+18);
});

test('看完观察页才移走人影和车内士兵，换页不会改动存档时间',async()=>{
  for(const [n,cmd,field] of [[85,'listen to thin man','man'],[116,'examine soldiers','drivers']]){
    const game=await fromCorner(n),lines=[];
    game.ui.text=value=>lines.push(value);
    await game.processInput(cmd);
    const position=game.serialize().state;
    const when=i=>shedView(position,shedDisplayTurn(position,lines,i))[field];
    assert.equal(when(0),true);
    assert.equal(when(lines.length-1),false);
    assert.equal(shedDisplayTurn(position,[],0),position.turns);
    assert.deepEqual(game.serialize().state,position);
  }
});

test('从棚后喊话不消耗时间，读档、换人以及沿路往返都保留第一次出声的影响',async()=>{
  for(const [n,first,second] of [[85,'talk to thin man','talk to soldiers'],[82,'招呼士兵','招呼瘦男人'],
    [121,'talk to man','talk to soldiers'],[51,'talk to soldiers','talk to soldiers']]){
    const g=await fromCorner(n);
    const start=g.state.turns;
    assert.match(await say(g,first),/Who said that.*closest GI/s);
    assert.ok(!g.state.dead);assert.equal(g.state.turns,start);
    if(n===51){
      await say(g,'run n');await say(g,'run s');
      assert.equal(g.state.room,shed);assert.equal(g.state.turns,start+20);
    }
    const saved=g.serialize(),r=await restore(saved);
    const line=await say(r,second);
    assert.match(line,second==='招呼瘦男人'?/thin man points/:/One of the GIs points/);
    assert.match(line,/The shed!.*Lieutenant/s);
    assert.ok(r.state.dead);assert.equal(r.state.turns,saved.state.turns);
    assert.deepEqual(r.state.itemLoc,saved.state.itemLoc);
    const result=riverEndingResult(saved.state,r.state.serialize());
    assert.equal(result.intro,line);
    assert.equal(result.score,saved.state.score);
    assert.equal(result.turns,saved.state.turns);
    assert.equal(result.pages.length,3);
    const restored=await restore(saved);
    assert.equal(restored.state.dead,false);
    assert.match(await say(restored,'examine jeeps'),/shelter's entrance/);
  }
});
test('南与东北先询问，地图不画回环，折回不会耗时或留下待确认指令',async()=>{
  const g=await fromCorner(75);
  const original=g.serialize().state;
  const shown=sceneExits(shed,g.state,g.rooms);
  assert.ok(['s','ne'].every(d=>shown.some(e=>e.dir===d&&!e.locked)));
  const map=buildChapterMap({state:g.state,scenes:SCENES,rooms:g.rooms});
  assert.ok(!map.edges.some(e=>e.from===shed&&e.to===shed));
  for(const cmd of ['s','ne','run ne','跑向南','向东北跑','南','东北']){
    assert.match(await say(g,cmd),/continue anyway/);
    assert.deepEqual(g.serialize().state,original);
    assert.match(await say(g,'no'),/Smart move/);
    assert.equal(g.shedQuestion,null);
    assert.deepEqual(g.serialize().state,original);
  }
  await say(g,'s');const pending=g.serialize();
  await g.deserialize(pending);assert.ok(!g.shedQuestion);
  await say(g,'yes');assert.equal(g.state.dead,false);
  assert.equal(g.state.room,shed);
});

test('拒绝指名靠近掩体消耗观察的一拍，重放当拍人物与时限；查看车内及士兵独立处理',async()=>{
  const g=await fromCorner(81);
  const start=g.serialize();
  assert.ok(shedChoices(g.state,'examine shelter').some(o=>o.command==='enter shelter'));
  for(const cmd of ['enter shelter','靠近掩体','go to entrance','go to jeep','走向士兵','enter bunker','run to shelter']){
    const r=await restore(start);
    assert.match(await say(r,cmd),/towards the shelter/);
    assert.equal(r.state.turns,g.state.turns);
    assert.match(await say(r,'否'),/Smart move.*steps into view/s);
    assert.equal(desertClockView(r.state).seconds,desertClockView(g.state).seconds+15);
    assert.equal(r.state.dead,false);
  }
  assert.match(await say(g,'enter jeep'),/couldn't do that/);
  assert.match(await say(g,'look inside jeep'),/Little can be seen/);
  assert.match(await say(g,'听士兵'),/GIs are silent/);
  const late=await fromCorner(124);
  await say(late,'s');await say(late,'no');assert.equal(late.state.dead,false);
  await say(late,'enter shelter');await say(late,'no');
  assert.ok(late.state.hasFlag(DESERT_ENDING));assert.ok(!late.state.hasFlag(SHED_ENDING));
});

test('棚后主动离开走与跑各有原文，早晚从车或壕沟起身，终局只接一次，随身物不消失',async()=>{
  for(const n of [51,116,117,121,124]){
    const start=(await fromCorner(n)).serialize();
    for(const cmd of ['s','ne','run ne','run s','run to shelter','enter shelter']){
      const g=await restore(start),before=g.state.serialize();
      const south=cmd.endsWith(' s')||cmd==='s';
      const prompt=await say(g,cmd);
      assert.match(prompt,south?/pair of binoculars/:/a rifle/);
      assert.equal(prompt.includes('in the trenches'),n>=117);
      const result=await say(g,'yes'),after=g.state.serialize();
      assert.ok(after.dead);assert.equal(after.room,shed);
      assert.equal(after.turns,before.turns);assert.equal(after.score,before.score);
      assert.deepEqual(after.itemLoc,before.itemLoc);
      assert.match(result,cmd.startsWith('run')?/You run away/:/You march confidently/);
      assert.match(result,south?/drops his binoculars/:/with the rifle/);
      assert.match(result,n>=117?/out of his trench/:/out of his jeep/);
      const ending=riverEndingResult(before,after);
      assert.equal(ending.cause,'shed');assert.equal(ending.pages.length,3);
      assert.equal(ending.turns,before.turns);assert.equal(ending.intro,result);
      assert.deepEqual(riverEndingLead([result],ending),[result]);
      assert.equal(riverEndingResult(after,after),null);
      assert.equal((await restore(start)).state.dead,false);
    }
  }
});
