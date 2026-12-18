import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView,DESERT_ENDING} from '../desert-clock.js';
import {TOWER_ENDING,ladderChoices,guardedDescent,descendPastGuard} from '../tower-ladder.js';
import {riverEndingResult,riverEndingLead} from '../river-ending-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {mountainLensMotion} from '../mountain-optics-art.js';
import {createNarrativeDirector} from '../narrative.js';

async function entry(){
  let saved;
  const e=createPrologueSession({onAutosave:v=>{saved=v;}});
  const lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.turns=200;
  e.state.wear('watch');e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async(...steps)=>{
    lines.length=0;
    for(const command of steps)await e.processInput(command);
    return lines.join('\n');
  };
  await act('enter door');
  assert.equal(e.state.counters.desert_clock_arrival_turn,201);
  return {e,act,save:()=>saved};
}
async function base(){
  const g=await entry();
  await g.act(...Array(5).fill('look'),'w','d','d');
  assert.equal(g.e.state.room,'base_of_tower');
  assert.equal(g.e.state.cnt('tower_exposure'),2);
  return g;
}

test('同一时刻落地的两条路线，取镜重登后保留各自的梯台时间',async()=>{
  for(const outside of [false,true]){
    const {e,act}=await entry();
    e.state.take('splinter');
    const waits=Array(5).fill('wait');
    await act(...(outside?['w',...waits]:[...waits,'w']),'d','d');
    assert.equal(desertClockView(e.state).display,'5:00:45 am');
    assert.equal(e.state.cnt('tower_exposure'),outside?3:2);
    await act('run se','run se','run e','s','se','run ne','u','take binoculars',
      'd','take binoculars','u','s','d','nw','n','run w','run nw','run w','run n');
    assert.equal(e.state.room,'base_of_tower');
    assert.ok(e.state.carrying('binoculars'));
    assert.equal(desertClockView(e.state).display,'5:23:15 am');
    await act('u');
    assert.equal(e.state.hasFlag(TOWER_ENDING),outside);
    if(outside)continue;
    assert.equal(e.state.room,'tower_landing');
    assert.equal(desertClockView(e.state).display,'5:23:45 am');
    const save=e.serialize();
    const snap=()=>({...e.state.serialize(),visual:{player:{x:216,y:184},effects:true}});
    for(const [id,target,focus,reply] of [
      ['cables','ropes',67,/ropes and cables/],['light','searchlight',69,/very bright/],
      ['below','ground',0,/focus that closely/],
    ]){
      await e.deserialize(save);
      const marker=getHotspots(e.state,{heldItem:'binoculars'}).find(o=>o.id==='landing:'+id);
      const command=marker.actions[0].command;
      assert.equal(command,'look at '+target+' through binoculars');
      const before=snap(),text=await act(command);
      assert.match(text,reply);
      assert.ok(text.indexOf('A faint rumble')>text.search(reply));
      assert.equal(e.state.cnt('binoculars_shore_target'),focus);
      assert.ok(e.state.hasFlag(TOWER_ENDING));
      assert.equal(e.state.turns,before.turns);
      const view=mountainLensMotion(before,snap(),command);
      if(focus){
        assert.equal(view.target,target);
        const director=createNarrativeDirector();
        director.onCommand(before,snap(),command);
        director.update(.1);
        assert.equal(director.getState().currentEvent,'ranch_focus');
        director.closeLens();
        assert.equal(director.getState().currentEvent,'death');
        director.closeLens();
        assert.equal(director.getState().currentEvent,'death');
      }else assert.equal(view,null);
    }
    await e.deserialize(save);
    await act('d');
    assert.equal(e.state.dead,false);
    assert.equal(e.state.room,'base_of_tower');
    assert.equal(desertClockView(e.state).display,'5:24:00 am');
  }
});

test('车未离开时确认下梯被宪兵拦住，拒绝和读档不扣回合，第六拍能安全离开',async()=>{
  for(let beat=1;beat<=5;beat++){
    const {e,act,save}=await entry();
    await act(...Array(beat-1).fill('wait'),'w');
    const before=e.state.serialize(),checkpoint=save();
    assert.equal(guardedDescent(e.state),true);
    await act('time');
    assert.equal(guardedDescent(e.state),true);
    assert.deepEqual(e.state.serialize(),before);
    assert.equal(descendPastGuard(e),true);
    assert.equal(e.state.room,'tower_landing');
    assert.ok(e.state.dead);
    const result=riverEndingResult(before,e.state);
    assert.equal(result.cause,'tower_guard');
    assert.match(result.intro,/boots stomping up the ladder/);
    assert.doesNotMatch(result.intro,/Headlights/);
    assert.equal(result.turns,before.turns);assert.equal(result.score,before.score);
    assert.equal(descendPastGuard(e),false);
    assert.deepEqual(save(),checkpoint);
    await e.deserialize(checkpoint);
    await act(...Array(6-beat).fill('wait'));
    assert.equal(guardedDescent(e.state),false);
    assert.equal(descendPastGuard(e),false);
    await act('d','d');
    assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
    assert.equal(e.state.turns,209);
  }
});

test('塔底两拍上梯，地面途中不算暴露。中段退下来后一拍落地，存读保留危险',async()=>{
  for(const cmd of ['u','climb the ladder','爬塔','climb up ladder']){
    const {e,act,save}=await base();
    assert.match(await act('查看梯子'),/leads up/);
    const start=e.state.turns;
    assert.match(await act(cmd),/grasp the rungs/);
    assert.equal(e.state.turns,start+2);assert.equal(e.state.room,'tower_landing');
    assert.equal(e.state.cnt('tower_exposure'),3);
    await e.deserialize(save());
    assert.match(await act('w','in','out','inventory','time'),/edge of the landing/);
    assert.equal(e.state.turns,start+2);
    await act('下梯子');assert.equal(e.state.turns,start+3);
    assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
    await e.deserialize(save());
    assert.match(await act('u'),/Headlights/);
    assert.equal(e.state.turns,start+4);
    assert.equal(save().state.turns,start+3);
  }
});

test('第四次暴露进入河岸，观察、等待和再爬一级均触发，读档仍能折返',async()=>{
  for(const cmd of ['u','look down','查看梯子','wait','read watch']){
    const {e,act,save}=await base();
    await act('u');
    const before=e.state.serialize(),checkpoint=save();
    const text=await act(cmd);
    assert.match(text,/车灯/);assert.equal(e.state.dead,true);
    assert.equal(e.state.hasFlag(TOWER_ENDING),true);
    const result=riverEndingResult(before,e.state);
    assert.equal(result.cause,'tower_lights');assert.equal(result.turns,before.turns);
    assert.equal(riverEndingLead([text],result).join('').split('Headlights').length,2);
    assert.equal(result.pages.length,3);assert.deepEqual(save(),checkpoint);
    await e.deserialize(save());await act('d');
    assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
  }
});

test('先回棚屋能中断暴露，无法清空次数。整段等候从亮灯时才计数',async()=>{
  const {e,act}=await entry();
  await act('w');assert.equal(e.state.cnt('tower_exposure'),0);
  assert.match(await act('u','out'),/already outside/);assert.equal(e.state.turns,202);
  assert.match(await act('examine ladder'),/leads down/);
  await act('wait');assert.equal(e.state.turns,204);
  await act('wait','wait','wait');assert.equal(e.state.cnt('tower_exposure'),2);
  await act('in','look','look','w');assert.equal(e.state.cnt('tower_exposure'),3);
  assert.match(await act('wait'),/Headlights/);
  assert.equal(e.state.turns,211);
  const other=await entry();
  await other.act(...Array(5).fill('look'),'w','wait');
  assert.equal(other.e.state.turns,209);assert.equal(other.e.state.dead,true);
});

test('旧塔底存档按初次下塔补两次：途中天光、最后抵达、未到即结束各有落点',async()=>{
  for(const start of [318,321,324,325]){
    const {e,act}=await base(),legacy=e.serialize();
    legacy.state.turns=start;delete legacy.state.counters.tower_exposure;
    await e.deserialize(legacy);
    const text=await act('u');
    assert.equal(e.state.room,start===325?'base_of_tower':'tower_landing');
    assert.equal(e.state.turns,Math.min(start+2,325));
    assert.equal(e.state.hasFlag(DESERT_ENDING),start>=324);
    assert.ok(!e.state.hasFlag(TOWER_ENDING));
    if(start>=324){assert.match(text,/tower disappears/);continue;}
    if(start===321)assert.ok(text.indexOf('flare')>0&&text.indexOf('flare')<text.indexOf('spiderweb'));
    assert.equal(desertClockView(e.state).seconds,start===318?19710:19755);
    assert.equal(e.state.cnt('tower_exposure'),3);
    assert.equal(ladderChoices(e.state,'look').length,2);
  }
});
