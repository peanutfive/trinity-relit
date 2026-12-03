import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {createPrologueSession} from '../engine-adapter.js';
import {freeHiveObservation,handleHiveObservation,hiveObservationChoices,hiveObservationView,parseHiveObservation} from '../hive-observation.js';

function observe(s,input){
  const cmd=parseHiveObservation(s,input);
  assert.ok(cmd,input);
  const refusal=freeHiveObservation(s,cmd);
  if(refusal)return refusal;
  const lines=[];
  assert.ok(handleHiveObservation(s,{print:line=>lines.push(line)},cmd),input);
  return lines.join('\n');
}
test('看得到悬巢及低巢口；蜂群在未扰动时只能听见',()=>{
  const state=new GameState();state.room='under_cliff';
  assert.deepEqual(hiveObservationView(state.serialize()),{
    hiveVisible:true,beesVisible:false,buzzAudible:true,magpieAudible:false});
  const original=state.serialize();
  assert.match(observe(state,'examine the hive'),/dark opening in the bottom/);
  assert.equal(observe(state,'观察洞口'),observe(state,'examine opening'));
  assert.match(observe(state,'看蜜蜂'),/can't see any bees at the moment/);
  assert.match(observe(state,'听蜂群'),/ears ring/);
  assert.equal(observe(state,'listen'),observe(state,'听蜂巢'));
  assert.match(observe(state,'listen'),/frightening drone/);
  assert.match(observe(state,'闻蜂巢'),/sweet odor/);
  assert.match(freeHiveObservation(state,parseHiveObservation(state,'examine honey')),/any honey here/);
  for(const choice of hiveObservationChoices(state))assert.ok(observe(state,choice.command));
  assert.deepEqual(state.serialize(),original);
  assert.equal(parseHiveObservation(state,'take honey'),null);
});
test('喜鹊的配方不锁路线；正常鸟笼地点和飞离状态决定能否听见',()=>{
  const s=new GameState();s.room='cottage';s.placeItem('cage','cottage');
  assert.ok(hiveObservationView(s).magpieAudible);assert.deepEqual(hiveObservationChoices(s),[]);
  assert.match(observe(s,'听喜鹊'),/Milk and honey/);assert.match(observe(s,'ask magpie about honey'),/Ask magpie about honey/);
  const restored=GameState.deserialize(s.serialize());
  assert.equal(observe(s,'listen to magpie'),observe(restored,'listen to magpie'));
  s.setFlag('cottage_magpie_escaped');assert.match(observe(s,'听喜鹊'),/can't hear any magpie/);
  s.room='under_cliff';assert.equal(parseHiveObservation(s,'listen to magpie'),null);
});
test('两条小屋往返路线汇入同一蜂巢，无需先听喜鹊或交椰奶',async()=>{
  for(const trail of [
    [['sw','chasms_brink'],['e','under_cliff'],['w','chasms_brink'],['ne','bluff']],
    [['se','craters_edge'],['w','under_cliff'],['e','craters_edge'],['nw','bluff']],
  ]){
    const e=createPrologueSession();await e.transitionChapter({to:'wabe',roomCandidates:['cottage']});
    await e.processInput('open front door');const start=e.state.turns;
    for(const [command,room] of [['w','bluff'],...trail,['e','cottage']]){
      await e.processInput(command);assert.equal(e.state.room,room,command);
      if(room==='under_cliff'){assert.ok(hiveObservationView(e.state).buzzAudible);assert.match(observe(e.state,'examine hive'),/low enough to reach/);}
    }
    assert.equal(e.state.turns,start+6);assert.equal(e.state.cnt('magpie_listened_lines'),0);
  }
});

test('找不到蜂蜜后的下一次看巢或向西离开沿用原机的当前回合，读档保留',async()=>{
  for(const follow of ['w','examine hive']){
    const game=createPrologueSession();
    await game.transitionChapter({to:'wabe',roomCandidates:['under_cliff']});
    const start=game.state.turns;
    await game.processInput('examine honey');
    assert.equal(game.state.turns,start);
    await game.deserialize(game.serialize());
    await game.processInput(follow);
    assert.equal(game.state.turns,start);
    assert.equal(game.state.room,follow==='w'?'chasms_brink':'under_cliff');
    if(follow!=='w'){await game.processInput('w');assert.equal(game.state.turns,start+1);}
  }
});
