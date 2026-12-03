import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {advancePacificTide,freePacificTideAction,handlePacificTideAction,pacificTideView,restorePacificTide,waitAtPacificShore} from '../pacific-tide.js';

// A loaded normal island arrival begins at 39 points / 172 moves. Walking down,
// opening the box and pressing the button leaves three indoor moves behind.
function run(saved){
  const s=saved?GameState.deserialize(saved):new GameState();
  if(!saved){
    s.chapter='pacific';s.room='bottom_scaffold';s.turns=175;s.score=39;
    s.setFlag('mesa_scaffold_crossed');s.setCnt('pacific_watch_arrival_turn',172);
  }
  let feedback=[];
  const e={print:line=>feedback.push(line)};
  function step(command){
    feedback=[];
    if(typeof command==='string' && command.endsWith('_beach'))s.room=command;
    const free=freePacificTideAction(s,command);
    if(free)return free;
    s.turns++;
    if(command==='wait')assert.ok(waitAtPacificShore(s,e));
    else if(command?.verb)assert.ok(handlePacificTideAction(s,e,command),JSON.stringify(command));
    advancePacificTide(s,e);
    return feedback.join('\n');
  }
  return {s,e,step,view:()=>pacificTideView(s)};
}
const act=(verb,noun)=>({verb,noun});
function reach(w,turn){while(w.s.turns<turn)w.step();}
function west(){const w=run();w.step('south_beach');w.step('west_beach');return w;}

test('灰鳍只数海岸回合，转岸重新靠近，主动细看能提前认出宽吻海豚',()=>{
  const w=run();
  assert.match(w.step('south_beach'),/^$/);
  assert.match(w.step(act('examine','fin')),/can't see any fin/);
  assert.equal(w.s.turns,176);
  reach(w,178);
  assert.match(w.step(),/gray fin is gliding/);
  assert.equal(w.view().animal,'fin');
  assert.match(w.step('west_beach'),/fin reappears/);
  assert.match(w.step('north_beach'),/fin reappears/);
  const resumed=run(w.s.serialize());
  assert.match(resumed.step(act('examine','fin')),/glides closer.*bottle-nosed dolphin/s);
  assert.equal(resumed.view().animal,'dolphin');
  assert.match(resumed.step(act('examine','dolphin')),/stands on its tail/);
  assert.match(resumed.step(act('listen','dolphin')),/whistles endearingly/);
  const late=run();
  reach(late,186);late.step('south_beach');late.step('west_beach');
  assert.match(late.step(),/coconut floats away/);
  assert.equal(late.view().animal,null);
  assert.match(late.step(),/gray fin is gliding/);
});

test('西岸远椰、落在小岛、漂到潟湖与被海豚抛上沙滩属于同一物品，独立首取得三分',()=>{
  let w=west();
  assert.match(w.step(act('examine','tree')),/tree is heavy with coconuts/);
  assert.match(w.step(act('point','coconut')),/nothing unusual happens/);
  reach(w,184);
  assert.match(w.step(act('point','coconut')),/chatters mischievously.*faint plop/is);
  assert.equal(w.view().coconut,'islet');
  w=run(w.s.serialize());
  assert.match(w.step(act('examine','islet')),/coconut lying under the tree/);
  assert.match(w.step(act('take','coconut')),/from where you're standing/);
  reach(w,188);
  assert.match(w.step(act('point','coconut')),/hasn't risen high enough.*floats away/s);
  assert.equal(w.view().coconut,'floating');
  assert.ok(w.view().canSignal);
  w=run(w.s.serialize());
  assert.match(w.step(act('point','coconut')),/tosses it into the sand at your feet/);
  assert.equal(w.s.itemAt('coconut'),'west_beach');
  assert.equal(w.s.score,39);
  assert.match(w.step(act('take','coconut')),/went up by 3/);
  w=run(w.s.serialize());
  assert.equal(w.view().coconut,'carried');
  assert.match(w.step(act('drop','coconut')),/drop the coconut/);
  assert.match(w.step(act('take','coconut')),/Taken/);
  assert.equal(w.s.score,42);
  assert.match(w.step(act('examine','coconuts')),/coconuts in the tree/);
  w.step('south_beach');w.step('east_beach');
  assert.match(w.step(act('examine','tree')),/palm trees/);
  assert.match(w.step(act('examine','coconut')),/especially plump and juicy/);
  w.step(act('drop','coconut'));assert.equal(w.s.itemAt('coconut'),'east_beach');
});

test('错过离岸时刻是否仍能捞取取决于当前位置，保存后也不会重复生成或拾取',()=>{
  const early=west();reach(early,196);
  assert.match(early.step(act('point','coconut')),/tosses it into the sand/);
  assert.equal(early.view().coconut,'ground');
  const missed=west();reach(missed,196);
  assert.match(missed.step(),/coconut disappears/);
  assert.equal(missed.view().coconut,'gone');
  missed.step(act('point','coconut'));assert.equal(missed.s.itemAt('coconut'),'destroyed');
  const away=west();reach(away,189);
  away.step('north_beach');reach(away,198);
  away.step('west_beach');away.step();
  assert.match(away.step(act('point','coconut')),/tosses it into the sand/);
  const indoors=run();reach(indoors,195);
  indoors.step('south_beach');indoors.step('west_beach');
  assert.equal(indoors.view().coconut,'tree');
  assert.match(indoors.step(act('examine','coconut')),/in the tree/);
});

test('等待遇自然事件便停；读图、查状态不动表也不改变物位',()=>{
  const w=run();w.step('south_beach');
  for(const [turn,reply] of [[179,/fin is gliding/],[180,/fin glides closer/],[181,/bottle-nosed dolphin/],[183,/shore is shrinking/]]){
    const saved=w.s.serialize();
    assert.deepEqual(pacificTideView(saved),w.view());
    assert.deepEqual(w.s.serialize(),saved);
    assert.match(w.step('wait'),reply);
    assert.equal(w.s.turns,turn);
  }
  const original=run();original.s.clearFlag('mesa_scaffold_crossed');original.s.placeItem('coconut','east_beach');
  const before=original.s.serialize();
  assert.equal(handlePacificTideAction(original.s,original.e,act('examine','dolphin')),false);
  assert.equal(advancePacificTide(original.s,original.e),false);
  assert.deepEqual(original.s.serialize(),before);
});

test('缺少历史岸位的旧 T82 海岸存档仅推定一次，显式椰子物位和旧捷径始终保留',()=>{
  const old=run().s;
  old.room='south_beach';old.visited.add('south_beach');old.turns=211;
  restorePacificTide(old);
  assert.equal(pacificTideView(old).coconut,'floating');
  assert.ok(old.hasFlag('pacific_tide_estimated'));
  old.destroy('coconut');restorePacificTide(old);
  assert.equal(old.itemAt('coconut'),'destroyed');
  for(const loc of ['east_beach','inventory','west_beach','destroyed']){
    const saved=run().s;saved.turns=199;saved.visited.add('south_beach');saved.placeItem('coconut',loc);
    restorePacificTide(saved);
    assert.equal(saved.itemAt('coconut'),loc);
    assert.equal(saved.hasFlag('pacific_tide_estimated'),false);
  }
  const inland=run().s;inland.turns=211;restorePacificTide(inland);
  assert.equal(inland.itemAt('coconut'),undefined);
  const legacy=run().s;legacy.clearFlag('mesa_scaffold_crossed');legacy.turns=211;legacy.visited.add('west_beach');
  restorePacificTide(legacy);assert.deepEqual(legacy.counters,{pacific_watch_arrival_turn:172});
});

test('正式二维输入从上层下楼，腕表、等候、点明浮椰、实物拾放及读档共用同一进度',async()=>{
  const {createPrologueSession}=await import('../engine-adapter.js');
  const log=[];
  const birth=new GameState();
  birth.turns=172;birth.score=39;birth.room='scaffold';birth.chapter='pacific';
  birth.setFlag('mesa_scaffold_crossed');birth.setCnt('pacific_watch_arrival_turn',172);birth.wear('watch');
  const e=createPrologueSession({ui:{text:t=>log.push(t),system:t=>log.push(t),userInput(){},location(){},inventory(){}}});
  await e.deserialize({version:1,state:birth.serialize()});
  async function step(input,cost,pattern){
    log.length=0;const before=e.state.turns;
    await e.processInput(input);
    assert.equal(e.state.turns-before,cost,input);
    if(pattern)assert.match(log.join('\n'),pattern,input);
  }
  await step('d',1);await step('open box',1);await step('push red button',1);await step('s',1);
  await step('examine fin',0,/any fin here/);
  await step('time',0,/4:53:15 am/);
  await step('wait',3,/gray fin is gliding/);
  await step('w',1,/fin reappears/);
  await step('查看鱼鳍',1,/glides closer.*bottle-nosed dolphin/s);
  await step('examine islet',1,/barren crescent/);
  await step('examine tree',1,/tree is heavy/);
  await step('point at coconut',1,/chatters mischievously/);
  await step('examine coconut',1,/coconuts in the tree.*water.s edge/s);
  await step('point at coconut',1,/hasn.t risen high enough/);
  await e.deserialize(e.serialize());
  await step('examine islet',1,/coconut lying under the tree/);
  await step('listen to dolphin',1,/whistles endearingly/);
  await step('examine coconut',1,/under the tree.*floats away/s);
  await e.deserialize(e.serialize());
  await step('time',0,/4:56:30 am/);
  await step('指向椰子',1,/tosses it into the sand/);
  assert.equal(e.state.score,39);
  await step('take coconut',1,/went up by 3/);
  assert.equal(e.state.score,42);
  await step('drop coconut',1,/drop the coconut/);
  await e.deserialize(e.serialize());
  await step('take coconut',1,/Taken/);assert.equal(e.state.score,42);
});

test('带回台地的完整椰子保留原版描述，读档、放下与再取不会重复给分',async()=>{
  const {createPrologueSession}=await import('../engine-adapter.js');
  const state=new GameState(),messages=[];
  state.chapter='wabe';state.room='wabe_mesa';state.score=42;
  state.setFlag('mesa_scaffold_crossed');state.setFlag('pacific_coconut_retrieved');
  state.setFlag('pacific_coconut_scored');state.take('coconut');
  const game=createPrologueSession({ui:{text:t=>messages.push(t),system(){},userInput(){},location(){},inventory(){}}});
  await game.deserialize({version:1,state:state.serialize()});
  for(const command of ['examine coconut','drop coconut','examine coconut','take coconut','examine coconut']){
    messages.length=0;
    await game.processInput(command);
    if(command==='examine coconut')assert.match(messages.join('\n'),/The coconut looks especially plump and juicy\./);
    assert.equal(game.state.score,42);
  }
  assert.ok(game.state.has('coconut'));
});
